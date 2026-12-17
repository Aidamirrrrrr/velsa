export type RateLimiterOptions = {
    /** Окно подсчёта запросов, мс. */
    windowMs: number;
    /** Сколько запросов ключ может сделать за окно. */
    max: number;
    /** Порог числа ключей, после которого устаревшие вычищаются. */
    maxKeys?: number;
};

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export type RateLimiter = {
    /** Регистрирует запрос ключа и сообщает, принят ли он. Выполняется синхронно. */
    check(key: string, now?: number): RateLimitResult;
    /** Сбрасывает состояние; используется в тестах. */
    reset(): void;
};

/**
 * Ограничитель частоты со скользящим окном. Состояние хранится в памяти процесса:
 * SQLite работает в одном экземпляре. Проверка и запись метки выполняются без `await`,
 * поэтому параллельные запросы одного процесса не обходят лимит.
 */
export function createRateLimiter({
    windowMs,
    max,
    maxKeys = 10_000,
}: RateLimiterOptions): RateLimiter {
    const attempts = new Map<string, number[]>();

    function prune(now: number): void {
        for (const [key, stamps] of attempts) {
            const fresh = stamps.filter((stamp) => now - stamp < windowMs);
            if (fresh.length === 0) attempts.delete(key);
            else attempts.set(key, fresh);
        }
    }

    /**
     * Жёсткий предел числа ключей: сначала вычищаются устаревшие, затем самые старые
     * по порядку вставки, пока не останется 90% предела. Запас делает полный обход
     * редким даже при потоке новых ключей.
     */
    function evict(now: number): void {
        prune(now);
        const target = Math.floor(maxKeys * 0.9);
        for (const key of attempts.keys()) {
            if (attempts.size <= target) break;
            attempts.delete(key);
        }
    }

    return {
        check(key, now = Date.now()) {
            const recent = (attempts.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
            if (recent.length >= max) {
                attempts.set(key, recent);
                const retryMs = recent[0] + windowMs - now;
                return {
                    allowed: false,
                    retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)),
                };
            }
            recent.push(now);
            attempts.set(key, recent);
            if (attempts.size > maxKeys) evict(now);
            return { allowed: true };
        },
        reset() {
            attempts.clear();
        },
    };
}

/**
 * Ключ клиента: первый адрес `X-Forwarded-For`, затем `X-Real-IP`.
 * Доверять заголовку можно только за прокси, который его перезаписывает
 * (см. `scripts/edge/nginx.conf`).
 */
export function getClientKey(headers: Headers): string {
    const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || headers.get("x-real-ip")?.trim() || "local";
}

/** Ответ 429 с `Retry-After` в секундах. */
export function tooManyRequests(retryAfterSeconds: number): Response {
    return Response.json(
        { error: "Слишком много запросов. Повторите позже." },
        {
            status: 429,
            headers: {
                "Retry-After": String(retryAfterSeconds),
                "Cache-Control": "no-store",
                "X-Robots-Tag": "noindex, nofollow",
            },
        },
    );
}

/** Проверяет запрос по ограничителю; при отказе возвращает готовый ответ 429. */
export function limitRequest(limiter: RateLimiter, request: Request): Response | null {
    const result = limiter.check(getClientKey(request.headers));
    return result.allowed ? null : tooManyRequests(result.retryAfterSeconds);
}
