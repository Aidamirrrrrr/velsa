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

/** Доля предела ключей, до которой очищаются записи при переполнении. */
const EVICT_TARGET = 0.9;

/**
 * Ограничитель частоты в памяти процесса: не больше `max` действий
 * с одного ключа (обычно IP) за скользящее окно `windowMs`.
 * SQLite-приложение работает в одном экземпляре; при горизонтальном
 * масштабировании ограничитель заменяется общим хранилищем.
 * Проверка и запись метки выполняются без `await`, поэтому параллельные
 * запросы одного процесса не обходят лимит. Число ключей жёстко ограничено
 * `maxKeys`: сначала удаляются устаревшие записи, затем самые старые.
 */
export function createRateLimiter({
    windowMs,
    max,
    maxKeys = 10_000,
}: RateLimiterOptions): RateLimiter {
    const attempts = new Map<string, number[]>();

    function evict(now: number): void {
        for (const [key, stamps] of attempts) {
            const fresh = stamps.filter((stamp) => now - stamp < windowMs);
            if (fresh.length === 0) attempts.delete(key);
            else attempts.set(key, fresh);
        }
        const target = Math.floor(maxKeys * EVICT_TARGET);
        // Map хранит ключи в порядке вставки: первые записи самые старые.
        for (const key of attempts.keys()) {
            if (attempts.size <= target) break;
            attempts.delete(key);
        }
    }

    function check(key: string, now = Date.now()): RateLimitResult {
        const recent = (attempts.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
        if (recent.length >= max) {
            attempts.set(key, recent);
            const retryMs = recent[0] + windowMs - now;
            return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)) };
        }
        recent.push(now);
        // Повторная вставка переносит ключ в конец порядка вытеснения.
        attempts.delete(key);
        attempts.set(key, recent);
        if (attempts.size > maxKeys) evict(now);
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
