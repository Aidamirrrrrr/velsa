import { beforeEach, describe, expect, it, vi } from "vitest";

import { validatePurchase } from "./validatePurchase";

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock("@/shared/api/prisma", () => ({
    prisma: { product: { findUnique } },
}));

function product(overrides: Record<string, unknown> = {}) {
    return {
        stock: 5,
        preorder: false,
        variants: [{ size: "80×200" }, { size: "160×200" }],
        ...overrides,
    };
}

describe("validatePurchase", () => {
    beforeEach(() => {
        findUnique.mockReset();
        findUnique.mockResolvedValue(product());
    });

    it("возвращает наличие и допустимое количество для товара в наличии", async () => {
        const result = await validatePurchase({
            productId: "product-1",
            size: "80×200",
            quantity: 2,
        });

        expect(findUnique).toHaveBeenCalledWith({
            where: { id: "product-1" },
            select: {
                stock: true,
                preorder: true,
                variants: { select: { size: true } },
            },
        });
        expect(result).toEqual({ availability: "in_stock", maxQuantity: 5 });
    });

    it.each([
        [120, 99, 21],
        [120, 120, 0],
        [120, 125, 0],
        [500, 99, 99],
    ])(
        "при остатке %i и %i в корзине допускает ещё %i, не выдавая полный запас",
        async (stock, inCart, maxAdditional) => {
            findUnique.mockResolvedValue(product({ stock }));
            await expect(
                validatePurchase({ productId: "product-1", size: "160×200", quantity: 99, inCart }),
            ).resolves.toEqual({ availability: "in_stock", maxQuantity: 99, maxAdditional });
        },
    );

    it("не раскрывает больше запрошенного при небольшом повторном добавлении", async () => {
        findUnique.mockResolvedValue(product({ stock: 120 }));
        await expect(
            validatePurchase({ productId: "product-1", quantity: 1, inCart: 99 }),
        ).resolves.toEqual({ availability: "in_stock", maxQuantity: 99, maxAdditional: 1 });
    });

    it("не вычитает другие размеры из предзаказа", async () => {
        findUnique.mockResolvedValue(product({ stock: 0, preorder: true }));
        await expect(
            validatePurchase({ productId: "product-1", quantity: 1, inCart: 99 }),
        ).resolves.toEqual({ availability: "preorder", maxQuantity: 99 });
    });

    it("возвращает предзаказ при нулевом остатке", async () => {
        findUnique.mockResolvedValue(product({ stock: 0, preorder: true }));

        await expect(
            validatePurchase({ productId: "product-1", size: "80×200", quantity: 1 }),
        ).resolves.toEqual({ availability: "preorder", maxQuantity: 99 });
    });

    it("возвращает недоступность при нулевом остатке без предзаказа", async () => {
        findUnique.mockResolvedValue(product({ stock: 0, preorder: false }));

        await expect(
            validatePurchase({ productId: "product-1", size: "80×200", quantity: 1 }),
        ).resolves.toEqual({ availability: "out_of_stock", maxQuantity: 0 });
    });

    it("не ограничивает размер, если он не передан", async () => {
        await expect(validatePurchase({ productId: "product-1", quantity: 1 })).resolves.toEqual({
            availability: "in_stock",
            maxQuantity: 5,
        });
    });

    it("отклоняет неизвестный товар", async () => {
        findUnique.mockResolvedValue(null);

        await expect(
            validatePurchase({ productId: "unknown", size: "80×200", quantity: 1 }),
        ).resolves.toBeNull();
    });

    it("отклоняет размер, которого нет у товара", async () => {
        await expect(
            validatePurchase({ productId: "product-1", size: "200×200", quantity: 1 }),
        ).resolves.toBeNull();
    });

    it.each([
        ["пустой productId", { productId: "", quantity: 1 }],
        ["длинный productId", { productId: "x".repeat(65), quantity: 1 }],
        ["нулевое количество", { productId: "product-1", quantity: 0 }],
        ["дробное количество", { productId: "product-1", quantity: 1.5 }],
        ["количество больше предела", { productId: "product-1", quantity: 100 }],
        ["пустой размер", { productId: "product-1", size: "", quantity: 1 }],
        ["длинный размер", { productId: "product-1", size: "x".repeat(33), quantity: 1 }],
        ["отрицательное количество в корзине", { productId: "product-1", quantity: 1, inCart: -1 }],
        ["дробное количество в корзине", { productId: "product-1", quantity: 1, inCart: 1.5 }],
        ["количество в корзине строкой", { productId: "product-1", quantity: 1, inCart: "99" }],
        [
            "слишком большое количество в корзине",
            { productId: "product-1", quantity: 1, inCart: Number.MAX_SAFE_INTEGER + 1 },
        ],
        ["не объект", null],
    ])("отклоняет некорректный ввод: %s", async (_name, input) => {
        await expect(validatePurchase(input)).resolves.toBeNull();
        expect(findUnique).not.toHaveBeenCalled();
    });
});
