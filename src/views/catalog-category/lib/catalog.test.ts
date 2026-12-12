import { describe, expect, it } from "vitest";

import {
    buildCatalogHref,
    formatPrice,
    hasActiveCatalogFilters,
    parseCatalogFilters,
    pluralizeProducts,
} from "./catalog";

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

describe("buildCatalogHref с фильтрами", () => {
    it("сохраняет фильтры вместе с сортировкой и страницей", () => {
        expect(
            buildCatalogHref("mattresses", {
                sort: "price-asc",
                page: 2,
                filters: {
                    minPrice: 20000,
                    maxPrice: 50000,
                    firmness: ["Средняя", "Жёсткая"],
                    size: ["90x200", "160x200"],
                },
            }),
        ).toBe(
            "/catalog/mattresses?sort=price-asc&minPrice=20000&maxPrice=50000&firmness=%D0%A1%D1%80%D0%B5%D0%B4%D0%BD%D1%8F%D1%8F&firmness=%D0%96%D1%91%D1%81%D1%82%D0%BA%D0%B0%D1%8F&size=90x200&size=160x200&page=2",
        );
    });
});

describe("parseCatalogFilters", () => {
    const facets = {
        firmness: ["Мягкая", "Средняя", "Жёсткая"],
        size: ["90x200", "160x200"],
    };

    it("оставляет только допустимые значения фасетов и числовой диапазон", () => {
        expect(
            parseCatalogFilters(
                {
                    minPrice: "20000",
                    maxPrice: "50000",
                    firmness: ["Средняя", "Средняя", "неизвестная"],
                    size: ["160x200", "invalid"],
                },
                facets,
            ),
        ).toEqual({
            minPrice: 20000,
            maxPrice: 50000,
            firmness: ["Средняя"],
            size: ["160x200"],
        });
    });

    it("игнорирует некорректный диапазон цены", () => {
        expect(
            parseCatalogFilters({ minPrice: "-10", maxPrice: "1000.5", size: "90x200" }, facets),
        ).toEqual({ minPrice: undefined, maxPrice: undefined, firmness: [], size: ["90x200"] });
        expect(parseCatalogFilters({ minPrice: "50000", maxPrice: "20000" }, facets)).toMatchObject(
            { minPrice: undefined, maxPrice: undefined },
        );
        expect(parseCatalogFilters({ minPrice: "1000000001" }, facets).minPrice).toBeUndefined();
    });

    it("сохраняет обратный диапазон только для исправления, а не для запросов и ссылок", () => {
        const filters = parseCatalogFilters({ minPrice: "40000", maxPrice: "10000" }, facets);
        expect(filters.rejectedPriceRange).toEqual({ minPrice: 40000, maxPrice: 10000 });
        expect(hasActiveCatalogFilters(filters)).toBe(false);
        expect(buildCatalogHref("mattresses", { filters, page: 2 })).toBe(
            "/catalog/mattresses?page=2",
        );
    });
});

describe("hasActiveCatalogFilters", () => {
    it("определяет, выбран ли фильтр", () => {
        expect(hasActiveCatalogFilters({ firmness: [], size: [] })).toBe(false);
        expect(hasActiveCatalogFilters({ minPrice: 0, firmness: [], size: [] })).toBe(true);
    });
});
