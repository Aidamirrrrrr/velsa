import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));

vi.mock("@/shared/api/prisma", () => ({
    prisma: { product: { findMany } },
}));

import { getRecommendedProducts } from "./recommended";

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
    isHit: true,
    isNew: false,
    variants: [{ size: "160x200", price: 42_000, sortOrder: 1 }],
    ...overrides,
});

describe("getRecommendedProducts", () => {
    beforeEach(() => findMany.mockReset());

    it("берёт до восьми хитов и преобразует их в карточки", async () => {
        findMany.mockResolvedValue([product()]);

        const result = await getRecommendedProducts();

        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { isHit: true },
                orderBy: { createdAt: "desc" },
                take: 8,
            }),
        );
        expect(result[0]).toMatchObject({
            id: "product-1",
            href: "/product/comfort-mattress",
            image: { src: "/images/comfort.jpg", alt: "Матрас Комфорт" },
        });
    });

    it("возвращает пустой список без хитов", async () => {
        findMany.mockResolvedValue([]);

        await expect(getRecommendedProducts()).resolves.toEqual([]);
    });
});
