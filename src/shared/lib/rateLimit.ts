export type RateLimiterOptions = {
    /** Окно подсчёта запросов, мс. */
    windowMs: number;
    /** Сколько запросов ключ может сделать за окно. */
    max: number;
    /** Предел числа хранимых ключей; по умолчанию 10 000. */
    maxKeys?: number;
};

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export type RateLimiter = {
    /** Регистрирует запрос ключа и сообщает, принят ли он, и через сколько можно повторить. */
    check: (key: string, now?: number) => RateLimitResult;
    /** Можно ли принять ещё одно действие с этого ключа; при `true` попытка учитывается. */
    allow: (key: string, now?: number) => boolean;
    /** Сбрасывает все счётчики; используется в тестах. */
    reset: () => void;
};

/**
 * Ограничитель частоты в памяти процесса: не больше `max` действий
 * с одного ключа (обычно IP) за скользящее окно `windowMs`.
 * SQLite-приложение работает в одном экземпляре; при горизонтальном
 * масштабировании ограничитель заменяется общим хранилищем.
 * Проверка и запись метки выполняются без `await`, поэтому параллельные
 * запросы одного процесса не обходят лимит. Число ключей жёстко ограничено
 * `maxKeys`: новый ключ получает только освободившееся окно, действующие квоты не вытесняются.
 */
export function createRateLimiter({
    windowMs,
    max,
    maxKeys = 10_000,
}: RateLimiterOptions): RateLimiter {
    const attempts = new Map<string, number[]>();

    if (!Number.isSafeInteger(maxKeys) || maxKeys < 1) {
        throw new RangeError("maxKeys must be a positive integer");
    }

    function retryAfter(expiry: number, now: number): RateLimitResult {
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((expiry - now) / 1000)) };
    }

    function check(key: string, now = Date.now()): RateLimitResult {
        if (!attempts.has(key) && attempts.size >= maxKeys) {
            // Последние принятые запросы упорядочены порядком вставки.
            // Проверяем лишь самую старую запись, не сканируя всю таблицу.
            const oldest = attempts.entries().next().value;
            if (oldest) {
                const [oldestKey, stamps] = oldest;
                const expiry = stamps[stamps.length - 1] + windowMs;
                if (now < expiry) return retryAfter(expiry, now);
                attempts.delete(oldestKey);
            }
        }
        const recent = (attempts.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
        if (recent.length >= max) {
            attempts.set(key, recent);
            return retryAfter(recent[0] + windowMs, now);
        }
        recent.push(now);
        // Повторная вставка переносит ключ в конец порядка освобождения.
        attempts.delete(key);
        attempts.set(key, recent);
        return { allowed: true };
    }

    return {
        check,
        allow: (key, now) => check(key, now).allowed,
        reset() {
            attempts.clear();
        },
    };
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

/** Проверяет ключ клиента по ограничителю; при отказе возвращает готовый ответ 429. */
export function limitRequest(limiter: RateLimiter, key: string): Response | null {
    const result = limiter.check(key);
    return result.allowed ? null : tooManyRequests(result.retryAfterSeconds);
}
