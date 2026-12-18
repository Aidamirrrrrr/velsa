export type RateLimiter = {
    /** Можно ли принять ещё одно действие с этого ключа; при `true` попытка учитывается. */
    allow: (key: string, now?: number) => boolean;
    /** Сбрасывает все счётчики; используется в тестах. */
    reset: () => void;
};

/** Сколько ключей хранить до очистки устаревших записей. */
const PRUNE_THRESHOLD = 1000;

/**
 * Ограничитель частоты в памяти процесса: не больше `max` действий
 * с одного ключа (обычно IP) за скользящее окно `windowMs`.
 * SQLite-приложение работает в одном экземпляре; при горизонтальном
 * масштабировании ограничитель заменяется общим хранилищем.
 */
export function createRateLimiter({
    windowMs,
    max,
}: {
    windowMs: number;
    max: number;
}): RateLimiter {
    const attempts = new Map<string, number[]>();

    function prune(now: number): void {
        for (const [key, timestamps] of attempts) {
            const fresh = timestamps.filter((timestamp) => now - timestamp < windowMs);
            if (fresh.length === 0) {
                attempts.delete(key);
            } else {
                attempts.set(key, fresh);
            }
        }
    }

    return {
        allow(key, now = Date.now()) {
            const recent = (attempts.get(key) ?? []).filter(
                (timestamp) => now - timestamp < windowMs,
            );

            if (recent.length >= max) {
                attempts.set(key, recent);
                return false;
            }

            recent.push(now);
            attempts.set(key, recent);

            if (attempts.size > PRUNE_THRESHOLD) {
                prune(now);
            }

            return true;
        },
        reset() {
            attempts.clear();
        },
    };
}
