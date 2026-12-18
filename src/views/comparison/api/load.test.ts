// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/prisma", () => ({ prisma: { product: { findMany } } }));
import { loadComparison } from "./load";

describe("Публичная выборка для сравнения", () => {
    it("не читает весь каталог по ошибочному запросу и не доверяет лишним идентификаторам", async () => {
        for (const input of [[], null, {}, ["p", "p"], ["../name"], ["1", "2", "3", "4", "5"]]) {
            expect(await loadComparison(input)).toBeNull();
        }
        expect(findMany).not.toHaveBeenCalled();
    });
    it("читает из каталога, не выдаёт внутренний остаток, состояние пропавшего товара не выдумывает", async () => {
        findMany.mockResolvedValue([
            {
                id: "a",
                slug: "first",
                name: "Первый",
                stock: 10,
                variants: [{ size: "80×190", price: 500, sortOrder: 0 }],
                price: 900,
                category: { name: "Тест" },
            },
        ]);
        const rows = await loadComparison(["missing", "a"]);
        expect(findMany.mock.calls[0][0].where).toEqual({ id: { in: ["missing", "a"] } });
        expect(rows).toHaveLength(1);
        expect(rows?.[0]).toMatchObject({ name: "Первый", sizes: [{ price: 500 }] });
        expect(rows?.[0]).not.toHaveProperty("stock");
    });
});
