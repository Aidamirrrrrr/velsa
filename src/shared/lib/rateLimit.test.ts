// @vitest-environment node
import { describe, expect, it } from "vitest";

import { createRateLimiter, getClientKey, limitRequest, tooManyRequests } from "./rateLimit";

describe("createRateLimiter", () => {
    it("отклоняет запросы сверх лимита и сообщает время ожидания", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
        expect(limiter.check("a", 1_000).allowed).toBe(true);
        expect(limiter.check("a", 11_000).allowed).toBe(true);
        expect(limiter.check("a", 21_000)).toEqual({ allowed: false, retryAfterSeconds: 40 });
    });

    it("не смешивает ключи", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
        limiter.check("a", 0);
        expect(limiter.check("a", 1).allowed).toBe(false);
        expect(limiter.check("b", 1).allowed).toBe(true);
    });

    it("принимает запросы после окна", () => {
        const limiter = createRateLimiter({ windowMs: 1_000, max: 1 });
        limiter.check("a", 0);
        expect(limiter.check("a", 999).allowed).toBe(false);
        expect(limiter.check("a", 1_000).allowed).toBe(true);
    });

    it("вычищает устаревшие ключи при превышении maxKeys", () => {
        const limiter = createRateLimiter({ windowMs: 1_000, max: 1, maxKeys: 2 });
        limiter.check("a", 0);
        limiter.check("b", 0);
        limiter.check("c", 5_000);
        // после очистки a и b снова получают свободный слот
        expect(limiter.check("a", 5_001).allowed).toBe(true);
    });
});

describe("жёсткий предел ключей", () => {
    it("не даёт карте расти и вытесняет самые старые ключи", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 1, maxKeys: 10 });
        for (let index = 0; index < 11; index += 1) limiter.check(`k${index}`, index);
        // k0..k1 вытеснены (остаётся 9 ключей), k10 помнится, k5 помнится
        expect(limiter.check("k0", 20).allowed).toBe(true);
        expect(limiter.check("k10", 21).allowed).toBe(false);
        expect(limiter.check("k5", 22).allowed).toBe(false);
    });
});

describe("getClientKey и ответ 429", () => {
    it("берёт первый адрес X-Forwarded-For, затем X-Real-IP, иначе local", () => {
        expect(getClientKey(new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe(
            "1.1.1.1",
        );
        expect(getClientKey(new Headers({ "x-real-ip": "3.3.3.3" }))).toBe("3.3.3.3");
        expect(getClientKey(new Headers())).toBe("local");
    });

    it("отвечает 429 с Retry-After и no-store", () => {
        const response = tooManyRequests(7);
        expect(response.status).toBe(429);
        expect(response.headers.get("Retry-After")).toBe("7");
        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });

    it("limitRequest возвращает null в пределах лимита и 429 после", () => {
        const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
        const request = new Request("https://velsa.test/api", {
            headers: { "x-forwarded-for": "9.9.9.9" },
        });
        expect(limitRequest(limiter, request)).toBeNull();
        expect(limitRequest(limiter, request)?.status).toBe(429);
    });
});
