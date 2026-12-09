import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/prisma", () => ({
    prisma: { product: { findMany } },
}));

import { getHomeProductCarousels } from "./homeProducts";

const product = (overrides: Record<string, unknown> = {}) => ({
    id: "product-1",
    slug: "comfort-mattress",
    name: "Матрас Комфорт",
    description: "Средняя жёсткость",
    imageUrl: "/images/comfort.jpg",
    imageAlt: "Матрас Комфорт",
    firmness: "Средняя",
    heightCm: 22,
    maxLoadKg: 130,
    isHit: false,
    isNew: false,
    stock: 10,
    preorder: false,
    variants: [{ size: "160x200", price: 42000, sortOrder: 1 }],
    ...overrides,
});

describe("getHomeProductCarousels", () => {
    beforeEach(() => findMany.mockReset());

    it("загружает хиты и новинки отдельными ограниченными выборками", async () => {
        findMany
            .mockResolvedValueOnce([product({ isHit: true })])
            .mockResolvedValueOnce([product({ id: "product-2", isNew: true })]);

        const result = await getHomeProductCarousels();

        expect(findMany).toHaveBeenNthCalledWith(1, {
            where: { isHit: true },
            select: {
                id: true,
                slug: true,
                name: true,
                description: true,
                imageUrl: true,
                imageAlt: true,
                firmness: true,
                heightCm: true,
                maxLoadKg: true,
                isHit: true,
                isNew: true,
                stock: true,
                preorder: true,
                variants: { select: { size: true, price: true, sortOrder: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 8,
        });
        expect(findMany).toHaveBeenNthCalledWith(2, {
            where: { isNew: true },
            select: {
                id: true,
                slug: true,
                name: true,
                description: true,
                imageUrl: true,
                imageAlt: true,
                firmness: true,
                heightCm: true,
                maxLoadKg: true,
                isHit: true,
                isNew: true,
                stock: true,
                preorder: true,
                variants: { select: { size: true, price: true, sortOrder: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 8,
        });
        expect(result.hits.map((item) => item.id)).toEqual(["product-1"]);
        expect(result.newItems.map((item) => item.id)).toEqual(["product-2"]);
    });

    it("возвращает пустые списки, если товары не отмечены", async () => {
        findMany.mockResolvedValue([]);

        await expect(getHomeProductCarousels()).resolves.toEqual({ hits: [], newItems: [] });
    });
});
