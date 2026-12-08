/** Окно ограничения частоты заявок, мс. */
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

/** Сколько заявок с одного адреса допустимо за окно. */
export const RATE_LIMIT_MAX = 5;

const attempts = new Map<string, number[]>();

/** Удаляет устаревшие записи, чтобы карта не росла бесконечно. */
function prune(map: Map<string, number[]>, now: number): void {
    for (const [key, timestamps] of map) {
        const fresh = timestamps.filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);
        if (fresh.length === 0) {
            map.delete(key);
        } else {
            map.set(key, fresh);
        }
    }
}

/**
 * Проверяет, можно ли принять ещё одну заявку с этого адреса.
 * Ограничение хранится в памяти процесса: SQLite работает в одном экземпляре,
 * а при горизонтальном масштабировании его заменит общий лимитер.
 */
export function allowCallbackRequest(ip: string, now = Date.now()): boolean {
    const recent = (attempts.get(ip) ?? []).filter(
        (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
    );

    if (recent.length >= RATE_LIMIT_MAX) {
        attempts.set(ip, recent);
        return false;
    }

    recent.push(now);
    attempts.set(ip, recent);

    if (attempts.size > 1000) {
        prune(attempts, now);
    }

    return true;
}

/** Сбрасывает ограничения; используется в тестах. */
export function resetCallbackRateLimit(): void {
    attempts.clear();
}
