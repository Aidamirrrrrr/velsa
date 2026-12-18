import { describe, expect, it } from "vitest";

import { createRateLimiter } from "./rateLimit";

describe("createRateLimiter", () => {
    it("пропускает действия в пределах лимита и блокирует сверх него", () => {
        const limiter = createRateLimiter({ windowMs: 1000, max: 2 });

        expect(limiter.allow("ip", 0)).toBe(true);
        expect(limiter.allow("ip", 10)).toBe(true);
        expect(limiter.allow("ip", 20)).toBe(false);
    });

    it("считает ключи отдельно и освобождает окно со временем", () => {
        const limiter = createRateLimiter({ windowMs: 1000, max: 1 });

        expect(limiter.allow("a", 0)).toBe(true);
        expect(limiter.allow("b", 0)).toBe(true);
        expect(limiter.allow("a", 500)).toBe(false);
        expect(limiter.allow("a", 1001)).toBe(true);
    });

    it("сбрасывает счётчики", () => {
        const limiter = createRateLimiter({ windowMs: 1000, max: 1 });
        limiter.allow("ip", 0);
        limiter.reset();

        expect(limiter.allow("ip", 1)).toBe(true);
    });
});
