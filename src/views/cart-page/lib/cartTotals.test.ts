import { describe, expect, it } from "vitest";

import type { CartItem } from "@/entities/cart";
import { countCartItems, getCartItemKey, sumCartItems } from "./cartTotals";

function item(overrides: Partial<CartItem> = {}): CartItem {
    return {
        productId: "product-1",
        slug: "velsa-classic",
        name: "Вельса Классик",
        price: 32_538,
        quantity: 1,
        ...overrides,
    };
}

describe("getCartItemKey", () => {
    it("различает размеры одного товара", () => {
        expect(getCartItemKey(item({ size: "80×200" }))).not.toBe(
            getCartItemKey(item({ size: "160×200" })),
        );
    });

    it("даёт отдельный ключ позиции без размера", () => {
        expect(getCartItemKey(item())).toBe("product-1::");
        expect(getCartItemKey(item({ size: "" }))).toBe("product-1::");
    });
});

describe("sumCartItems", () => {
    it("учитывает цену и количество", () => {
        expect(sumCartItems([item({ quantity: 2 }), item({ price: 10_000, quantity: 3 })])).toBe(
            95_076,
        );
    });

    it("возвращает 0 для пустого списка", () => {
        expect(sumCartItems([])).toBe(0);
    });
});

describe("countCartItems", () => {
    it("суммирует количество единиц", () => {
        expect(countCartItems([item({ quantity: 2 }), item({ quantity: 3 })])).toBe(5);
    });
});
