import { beforeEach, describe, expect, it, vi } from "vitest";

const { findCategory, countProducts, findProducts, groupFirmness, groupSizes } = vi.hoisted(() => ({
    findCategory: vi.fn(),
    countProducts: vi.fn(),
    findProducts: vi.fn(),
    groupFirmness: vi.fn(),
    groupSizes: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/prisma", () => ({
    prisma: {
        category: { findUnique: findCategory },
        product: { count: countProducts, findMany: findProducts, groupBy: groupFirmness },
        productVariant: { groupBy: groupSizes },
    },
}));

import { getCatalogPage } from "./catalog";

describe("getCatalogPage filters", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        findCategory.mockResolvedValue({
            id: "parent",
            slug: "mattresses",
            name: "Матрасы",
            description: null,
            seoTitle: null,
            seoDescription: null,
            children: [{ id: "child", slug: "kids", name: "Детские", sortOrder: 1 }],
            parent: null,
        });
        findProducts.mockResolvedValue([]);
        groupFirmness.mockResolvedValue([{ firmness: "Жёсткая" }, { firmness: "Средняя" }]);
        groupSizes.mockResolvedValue([{ size: "160x200" }, { size: "90x200" }]);
        countProducts.mockResolvedValue(1);
    });

    it("ограничивает цену и размер одним и тем же вариантом", async () => {
        const result = await getCatalogPage("mattresses", {
            sort: "popular",
            page: 1,
            filters: {
                minPrice: "20000",
                maxPrice: "50000",
                firmness: ["Средняя", "Жёсткая"],
                size: ["90x200", "160x200"],
            },
        });

        expect(result?.facets).toEqual({
            firmness: ["Жёсткая", "Средняя"],
            size: ["160x200", "90x200"],
        });
        expect(countProducts).toHaveBeenCalledWith({
            where: {
                categoryId: { in: ["parent", "child"] },
                firmness: { in: ["Средняя", "Жёсткая"] },
                variants: {
                    some: {
                        size: { in: ["90x200", "160x200"] },
                        price: { gte: 20000, lte: 50000 },
                    },
                },
            },
        });
    });
});
