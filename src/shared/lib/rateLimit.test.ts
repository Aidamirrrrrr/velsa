// @vitest-environment node
import { describe, expect, it } from "vitest";

import { createRateLimiter, limitRequest, tooManyRequests } from "./rateLimit";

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

    it("сообщает время ожидания при отказе", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
        expect(limiter.check("a", 1_000).allowed).toBe(true);
        expect(limiter.check("a", 11_000).allowed).toBe(true);
        expect(limiter.check("a", 21_000)).toEqual({ allowed: false, retryAfterSeconds: 40 });
    });

    it("не хранит больше maxKeys ключей даже при свежих записях", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 1, maxKeys: 10 });
        for (let index = 0; index < 100; index += 1) limiter.check(`ip-${index}`, index);
        // самые старые ключи вытеснены и снова получают слот, свежие остаются под лимитом
        expect(limiter.check("ip-0", 200).allowed).toBe(true);
        expect(limiter.check("ip-99", 200).allowed).toBe(false);
    });
});

describe("ответ 429", () => {
    it("отвечает 429 с Retry-After, no-store и noindex", () => {
        const response = tooManyRequests(7);
        expect(response.status).toBe(429);
        expect(response.headers.get("Retry-After")).toBe("7");
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    });

    it("limitRequest возвращает null в пределах лимита и 429 после", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
        expect(limitRequest(limiter, "9.9.9.9")).toBeNull();
        expect(limitRequest(limiter, "9.9.9.9")?.status).toBe(429);
    });
});
