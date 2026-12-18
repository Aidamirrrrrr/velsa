import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/prisma", () => ({
    prisma: { product: { findMany } },
}));

import { getProductSearchSuggestions } from "./search";

describe("getProductSearchSuggestions", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        findMany.mockResolvedValue([]);
    });

    it("ограничивает список пятью товарами при сохранении общего Prisma-фильтра", async () => {
        expect(getProductSearchSuggestions).toBeTypeOf("function");

        await getProductSearchSuggestions("  матрас  ");

        expect(findMany).toHaveBeenCalledWith({
            where: {
                OR: expect.arrayContaining([
                    {
                        OR: [
                            { name: { contains: "матрас" } },
                            { description: { contains: "матрас" } },
                            { firmness: { contains: "матрас" } },
                            { category: { is: { name: { contains: "матрас" } } } },
                        ],
                    },
                    { OR: expect.arrayContaining([{ name: { contains: "Матрас" } }]) },
                ]),
            },
            include: { variants: true },
            take: 5,
        });
    });

    it("не обращается к Prisma для запроса короче двух символов", async () => {
        expect(getProductSearchSuggestions).toBeTypeOf("function");

        const result = await getProductSearchSuggestions("м");

        expect(result).toEqual({ query: null, products: [] });
        expect(findMany).not.toHaveBeenCalled();
    });
});
