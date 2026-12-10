import { describe, expect, it } from "vitest";

import { buildProductSearchWhere, normalizeSearchQuery } from "./search";

describe("normalizeSearchQuery", () => {
    it("обрезает пробелы по краям", () => {
        expect(normalizeSearchQuery("  Вельса Классик  ")).toBe("Вельса Классик");
    });

    it("ограничивает запрос ста символами", () => {
        const query = "а".repeat(101);

        expect(normalizeSearchQuery(query)).toBe("а".repeat(100));
    });

    it("не разрезает символы за пределами базовой многоязычной плоскости", () => {
        const query = "😀".repeat(101);

        expect(normalizeSearchQuery(query)).toBe("😀".repeat(100));
    });

    it.each([undefined, "", " \n ", ["матрас", "классик"]])(
        "возвращает отсутствие запроса для неподдерживаемого или пустого значения: %s",
        (value) => {
            expect(normalizeSearchQuery(value)).toBeNull();
        },
    );
});

describe("buildProductSearchWhere", () => {
    it("ищет по названию, описанию, жёсткости и названию категории", () => {
        expect(buildProductSearchWhere("Средняя")).toEqual({
            OR: [
                { name: { contains: "Средняя" } },
                { description: { contains: "Средняя" } },
                { firmness: { contains: "Средняя" } },
                { category: { is: { name: { contains: "Средняя" } } } },
            ],
        });
    });

    it("оставляет спецсимволы частью строкового значения условия", () => {
        expect(buildProductSearchWhere("%' OR 1=1 --")).toEqual({
            OR: [
                { name: { contains: "%' OR 1=1 --" } },
                { description: { contains: "%' OR 1=1 --" } },
                { firmness: { contains: "%' OR 1=1 --" } },
                { category: { is: { name: { contains: "%' OR 1=1 --" } } } },
            ],
        });
    });
});
