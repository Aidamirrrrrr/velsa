import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));

vi.mock("@/shared/api/prisma", () => ({
    prisma: { product: { findMany } },
}));

import { getFavoriteProducts, normalizeFavoriteProductIds } from "./products";

function product(id: string) {
    return {
        id,
        slug: `slug-${id}`,
        name: `Товар ${id}`,
        description: null,
        imageUrl: null,
        imageAlt: null,
        firmness: "Средняя",
        heightCm: 20,
        maxLoadKg: 100,
        isHit: false,
        isNew: false,
        stock: 5,
        preorder: false,
        variants: [
            { size: "160x200", price: 42000, sortOrder: 2 },
            { size: "90x200", price: 32000, sortOrder: 1 },
        ],
    };
}

describe("favorite product data", () => {
    beforeEach(() => findMany.mockReset());

    it("keeps unique non-empty string IDs within the supported limits", () => {
        const ids = normalizeFavoriteProductIds([
            "first",
            "first",
            "  ",
            12,
            "x".repeat(65),
            "second",
        ]);

        expect(ids).toEqual(["first", "second"]);
        expect(
            normalizeFavoriteProductIds(Array.from({ length: 120 }, (_, index) => `id-${index}`)),
        ).toHaveLength(100);
    });

    it("returns only existing products in the requested ID order", async () => {
        findMany.mockResolvedValue([product("second"), product("first")]);

        const result = await getFavoriteProducts(["first", "missing", "second", "first"]);

        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: { in: ["first", "missing", "second"] } },
                select: expect.objectContaining({
                    id: true,
                    slug: true,
                    name: true,
                    variants: { select: { size: true, price: true, sortOrder: true } },
                }),
            }),
        );
        expect(result.map(({ id }) => id)).toEqual(["first", "second"]);
        expect(result[0]).toMatchObject({
            slug: "slug-first",
            href: "/product/slug-first",
            sizes: [
                { value: "90x200", price: 32000 },
                { value: "160x200", price: 42000 },
            ],
        });
    });

    it("does not query products for an empty or invalid list", async () => {
        findMany.mockResolvedValue([]);

        await expect(getFavoriteProducts(["", null, 2])).resolves.toEqual([]);
        expect(findMany).not.toHaveBeenCalled();
    });
});
