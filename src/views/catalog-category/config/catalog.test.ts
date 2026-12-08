import { describe, expect, it } from "vitest";

import {
    CATALOG_PAGE_SIZE,
    parseCatalogPage,
    parseCatalogSort,
    SORT_OPTIONS,
    getSortLabel,
} from "./catalog";

describe("parseCatalogSort", () => {
    it("принимает известное значение", () => {
        expect(parseCatalogSort("price-asc")).toBe("price-asc");
    });

    it("возвращает популярность для неизвестного значения", () => {
        expect(parseCatalogSort("unknown")).toBe("popular");
        expect(parseCatalogSort(undefined)).toBe("popular");
    });

    it("берёт первое значение из массива", () => {
        expect(parseCatalogSort(["new", "price-desc"])).toBe("new");
    });
});

describe("parseCatalogPage", () => {
    it("возвращает первую страницу по умолчанию", () => {
        expect(parseCatalogPage(undefined)).toBe(1);
        expect(parseCatalogPage("0")).toBe(1);
        expect(parseCatalogPage("-3")).toBe(1);
        expect(parseCatalogPage("abc")).toBe(1);
    });

    it("принимает номер страницы из адреса", () => {
        expect(parseCatalogPage("3")).toBe(3);
        expect(parseCatalogPage(["2", "4"])).toBe(2);
    });
});

describe("getSortLabel", () => {
    it("возвращает подпись выбранной сортировки", () => {
        for (const option of SORT_OPTIONS) {
            expect(getSortLabel(option.value)).toBe(option.label);
        }
    });
});

describe("CATALOG_PAGE_SIZE", () => {
    it("показывает по 20 товаров, чтобы сетка 4×5 заполнялась полностью", () => {
        expect(CATALOG_PAGE_SIZE).toBe(20);
    });
});
