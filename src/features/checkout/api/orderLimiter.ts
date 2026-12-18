import { createRateLimiter } from "@/shared/lib/rateLimit";

/** Не больше 5 заказов с одного адреса за 10 минут. */
const orderLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5 });

/** Можно ли принять ещё один заказ с этого адреса. */
export function allowOrder(ip: string, now?: number): boolean {
    return orderLimiter.allow(ip, now);
}

/**
 * Сбрасывает ограничение; используется в тестах.
 * Модуль не помечен `"use server"`, поэтому функция не становится серверным действием.
 */
export function resetOrderRateLimit(): void {
    orderLimiter.reset();
}
