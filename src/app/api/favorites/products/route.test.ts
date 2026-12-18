import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getFavoriteProducts } = vi.hoisted(() => ({ getFavoriteProducts: vi.fn() }));

vi.mock("@/views/favorites", () => ({ getFavoriteProducts }));

import { POST } from "./route";

describe("POST /api/favorites/products", () => {
    beforeEach(() => getFavoriteProducts.mockReset());
    afterEach(() => vi.unstubAllEnvs());

    it("returns the selected products without enabling caching", async () => {
        getFavoriteProducts.mockResolvedValue([{ id: "product-1" }]);

        const response = await POST(
            new Request("http://localhost/api/favorites/products", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ productIds: ["product-1"] }),
            }),
        );

        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toContain("no-store");
        await expect(response.json()).resolves.toEqual({ products: [{ id: "product-1" }] });
        expect(getFavoriteProducts).toHaveBeenCalledWith(["product-1"]);
    });

    it("rejects malformed JSON and an invalid request shape", async () => {
        const malformed = await POST(
            new Request("http://localhost/api/favorites/products", {
                method: "POST",
                body: "{broken",
            }),
        );
        const invalidShape = await POST(
            new Request("http://localhost/api/favorites/products", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ productIds: "product-1" }),
            }),
        );

        expect(malformed.status).toBe(400);
        expect(invalidShape.status).toBe(400);
        expect(getFavoriteProducts).not.toHaveBeenCalled();
    });

    it("rejects request bodies larger than the supported limit", async () => {
        const response = await POST(
            new Request("http://localhost/api/favorites/products", {
                method: "POST",
                body: JSON.stringify({ productIds: ["x".repeat(20_000)] }),
            }),
        );

        expect(response.status).toBe(413);
        expect(getFavoriteProducts).not.toHaveBeenCalled();
    });

    it("responds 429 over the limit without touching the database", async () => {
        vi.stubEnv("VELSA_TRUST_EDGE", "nginx-overwrite");
        getFavoriteProducts.mockResolvedValue([]);
        const request = () =>
            new Request("http://localhost/api/favorites/products", {
                method: "POST",
                headers: {
                    "content-type": "application/json",
                    "x-forwarded-for": "198.51.100.8",
                    "x-real-ip": "198.51.100.8",
                },
                body: JSON.stringify({ productIds: ["product-1"] }),
            });
        for (let index = 0; index < 30; index += 1) {
            expect((await POST(request())).status).toBe(200);
        }
        getFavoriteProducts.mockClear();

        const response = await POST(request());

        expect(response.status).toBe(429);
        expect(response.headers.get("retry-after")).not.toBeNull();
        expect(getFavoriteProducts).not.toHaveBeenCalled();
    });
});
