import { describe, expect, it } from "vitest";

import {
    PRODUCT_AVAILABILITY_LABELS,
    getMaxPurchasableQuantity,
    getProductAvailability,
    isPurchasable,
} from "./availability";

describe("getProductAvailability", () => {
    it("считает товар доступным при положительном остатке", () => {
        expect(getProductAvailability({ stock: 12, preorder: false })).toBe("in_stock");
        expect(getProductAvailability({ stock: 1, preorder: true })).toBe("in_stock");
    });

    it("считает товар под заказ при нулевом остатке и включённом предзаказе", () => {
        expect(getProductAvailability({ stock: 0, preorder: true })).toBe("preorder");
    });

    it("считает товар недоступным при нулевом остатке без предзаказа", () => {
        expect(getProductAvailability({ stock: 0, preorder: false })).toBe("out_of_stock");
        expect(getProductAvailability({ stock: -3, preorder: false })).toBe("out_of_stock");
    });
});

describe("getMaxPurchasableQuantity", () => {
    it("ограничивает количество остатком", () => {
        expect(getMaxPurchasableQuantity({ stock: 3, preorder: false })).toBe(3);
    });

    it("ограничивает количество общим пределом корзины", () => {
        expect(getMaxPurchasableQuantity({ stock: 500, preorder: false })).toBe(99);
        expect(getMaxPurchasableQuantity({ stock: 0, preorder: true })).toBe(99);
    });

    it("не разрешает покупку недоступного товара", () => {
        expect(getMaxPurchasableQuantity({ stock: 0, preorder: false })).toBe(0);
    });
});

describe("isPurchasable", () => {
    it("разрешает покупку товара в наличии и под заказ", () => {
        expect(isPurchasable("in_stock")).toBe(true);
        expect(isPurchasable("preorder")).toBe(true);
        expect(isPurchasable("out_of_stock")).toBe(false);
    });
});

describe("PRODUCT_AVAILABILITY_LABELS", () => {
    it("даёт русские подписи для каждого состояния", () => {
        expect(PRODUCT_AVAILABILITY_LABELS).toEqual({
            in_stock: "В наличии",
            preorder: "Под заказ",
            out_of_stock: "Нет в наличии",
        });
    });
});
