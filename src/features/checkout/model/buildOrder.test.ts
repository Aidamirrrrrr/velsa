import { describe, expect, it } from "vitest";

import { buildOrder, type OrderProductRecord } from "./buildOrder";

const mattress: OrderProductRecord = {
    id: "m1",
    name: "Вирджиния Премиум",
    price: 30000,
    stock: 3,
    preorder: false,
    variants: [
        { size: "80x200", price: 30000 },
        { size: "160x200", price: 52000 },
    ],
};

const pillow: OrderProductRecord = {
    id: "p1",
    name: "Подушка",
    price: 4000,
    stock: 0,
    preorder: true,
    variants: [],
};

describe("buildOrder", () => {
    it("берёт цену размера из базы и считает итог", () => {
        const built = buildOrder(
            [
                { productId: "m1", size: "160x200", quantity: 2 },
                { productId: "p1", quantity: 1 },
            ],
            [mattress, pillow],
        );

        expect(built).toEqual({
            ok: true,
            total: 52000 * 2 + 4000,
            lines: [
                {
                    productId: "m1",
                    name: "Вирджиния Премиум",
                    size: "160x200",
                    price: 52000,
                    quantity: 2,
                    preorder: false,
                },
                {
                    productId: "p1",
                    name: "Подушка",
                    size: null,
                    price: 4000,
                    quantity: 1,
                    preorder: true,
                },
            ],
        });
    });

    it("учитывает остаток по всем размерам одного товара", () => {
        const result = buildOrder(
            [
                { productId: "m1", size: "80x200", quantity: 2 },
                { productId: "m1", size: "160x200", quantity: 2 },
            ],
            [mattress],
        );
        expect(result.ok).toBe(false);
    });
    it.each([
        ["неизвестный товар", [{ productId: "x", quantity: 1 }], /нет в каталоге/],
        ["товар с вариантами без размера", [{ productId: "m1", quantity: 1 }], /выберите размер/i],
        ["неизвестный размер", [{ productId: "m1", size: "90x190", quantity: 1 }], /Размер 90x190/],
        [
            "количество сверх остатка",
            [{ productId: "m1", size: "80x200", quantity: 4 }],
            /не больше 3/,
        ],
    ])("отклоняет %s", (_name, items, message) => {
        const built = buildOrder(items, [mattress, pillow]);

        expect(built.ok).toBe(false);
        expect(built.ok ? "" : built.message).toMatch(message);
    });

    it("не принимает товар без остатка и без предзаказа", () => {
        const built = buildOrder(
            [{ productId: "m1", size: "80x200", quantity: 1 }],
            [{ ...mattress, stock: 0 }],
        );

        expect(built).toEqual({ ok: false, message: expect.stringMatching(/закончился/) });
    });
});
