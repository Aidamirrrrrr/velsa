import { beforeEach, describe, expect, it, vi } from "vitest";

const { getProductSearchSuggestions, normalizeSearchSuggestionQuery } = vi.hoisted(() => ({
    getProductSearchSuggestions: vi.fn(),
    normalizeSearchSuggestionQuery: vi.fn((value: string | undefined) => {
        const query = value?.trim().slice(0, 100) ?? "";
        return query.length >= 2 ? query : null;
    }),
}));

vi.mock("@/features/product-search", () => ({
    getProductSearchSuggestions,
    normalizeSearchSuggestionQuery,
}));

import { GET } from "./route";

describe("GET /api/search-suggestions", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getProductSearchSuggestions.mockResolvedValue({
            query: "матрас",
            products: [
                { id: "product-1", href: "/product/velsa-classic", name: "Вельса Классик" },
                { id: "product-2", href: "/product/velsa-soft", name: "Вельса Софт" },
            ],
        });
    });

    it("returns only suggestion fields and no-store/noindex headers", async () => {
        expect(GET).toBeTypeOf("function");
        const response = await GET(new Request("http://localhost/api/search-suggestions?q=матрас"));

        expect(getProductSearchSuggestions).toHaveBeenCalledWith("матрас");
        expect(await response.json()).toEqual({
            suggestions: [
                { id: "product-1", href: "/product/velsa-classic", name: "Вельса Классик" },
                { id: "product-2", href: "/product/velsa-soft", name: "Вельса Софт" },
            ],
        });
        expect(response.headers.get("Cache-Control")).toContain("no-store");
        expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    });

    it.each(["?q=матрас&q=кровать", "?q=м", "", "?q=%20%20"])(
        "returns no suggestions for unsupported input %s",
        async (search) => {
            const response = await GET(
                new Request(`http://localhost/api/search-suggestions${search}`),
            );

            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ suggestions: [] });
            expect(getProductSearchSuggestions).not.toHaveBeenCalled();
        },
    );

    it("отвечает 429 сверх лимита и не обращается к базе", async () => {
        vi.stubEnv("VELSA_TRUST_EDGE", "nginx-overwrite");
        const request = () =>
            new Request("https://velsa.test/api/search-suggestions?q=матрас", {
                headers: { "x-forwarded-for": "198.51.100.7", "x-real-ip": "198.51.100.7" },
            });
        for (let index = 0; index < 60; index += 1) {
            expect((await GET(request())).status).toBe(200);
        }
        getProductSearchSuggestions.mockClear();

        const response = await GET(request());

        expect(response.status).toBe(429);
        expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
        expect(getProductSearchSuggestions).not.toHaveBeenCalled();
        vi.unstubAllEnvs();
    });
});
