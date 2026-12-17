import { createRateLimiter } from "@/shared/lib/rateLimit";

/** Окно ограничения частоты заявок, мс. */
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

/** Сколько заявок с одного адреса допустимо за окно. */
export const RATE_LIMIT_MAX = 5;

const limiter = createRateLimiter({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: RATE_LIMIT_MAX,
    maxKeys: 1000,
});

/**
 * Проверяет, можно ли принять ещё одну заявку с этого адреса.
 * Ограничение хранится в памяти процесса: SQLite работает в одном экземпляре,
 * а при горизонтальном масштабировании его заменит общий лимитер.
 */
export function allowCallbackRequest(ip: string, now = Date.now()): boolean {
    return limiter.check(ip, now).allowed;
}

/** Сбрасывает ограничения; используется в тестах. */
export function resetCallbackRateLimit(): void {
    limiter.reset();
}
