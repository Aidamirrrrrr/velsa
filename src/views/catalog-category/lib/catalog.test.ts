import { describe, expect, it } from "vitest";

import { buildCatalogHref, formatPrice, pluralizeProducts } from "./catalog";

describe("buildCatalogHref", () => {
    it("возвращает короткий адрес для значений по умолчанию", () => {
        expect(buildCatalogHref("mattresses")).toBe("/catalog/mattresses");
        expect(buildCatalogHref("mattresses", { sort: "popular", page: 1 })).toBe(
            "/catalog/mattresses",
        );
    });

    it("добавляет сортировку и страницу", () => {
        expect(buildCatalogHref("mattresses", { sort: "price-asc", page: 2 })).toBe(
            "/catalog/mattresses?sort=price-asc&page=2",
        );
    });

    it("не добавляет страницу 1", () => {
        expect(buildCatalogHref("mattresses", { sort: "new", page: 1 })).toBe(
            "/catalog/mattresses?sort=new",
        );
    });
});

describe("formatPrice", () => {
    it("разделяет разряды и добавляет рубль", () => {
        expect(formatPrice(46700)).toMatch(/^46[\s\u00a0\u202f]700[\s\u00a0\u202f]₽$/);
    });
});

describe("pluralizeProducts", () => {
    it.each([
        [1, "1 товар"],
        [2, "2 товара"],
        [3, "3 товара"],
        [4, "4 товара"],
        [5, "5 товаров"],
        [11, "11 товаров"],
        [12, "12 товаров"],
        [21, "21 товар"],
        [22, "22 товара"],
        [25, "25 товаров"],
    ])("склоняет %i как «%s»", (count, expected) => {
        expect(pluralizeProducts(count)).toBe(expected);
    });
});
