import { describe, it, expect } from "vitest";
import { normalizeSelection, changeSelection, comparisonPrice } from "./selection";

describe("Список сравнения", () => {
    it("принимает только идентификаторы без дубликатов, ограничивает длину и не удаляет первый при добавлении пятого", () => {
        expect(normalizeSelection(null)).toEqual([]);
        expect(normalizeSelection([null, "", "a", "a", "<ссылка>", "b", "c", "d", "e"])).toEqual([
            "a",
            "b",
            "c",
            "d",
        ]);
        expect(changeSelection(["a", "b", "c", "d"], "e")).toEqual(["a", "b", "c", "d"]);
        expect(changeSelection(["a", "b", "c", "d"], "b")).toEqual(["a", "c", "d"]);
    });
    it("не подменяет отсутствующую цену ценой другого размера", () => {
        const sizes = [{ value: "80×190", label: "80×190", price: 12000 }];
        expect(comparisonPrice(sizes, "80×190")).toBe(12000);
        expect(comparisonPrice(sizes, "160×200")).toBeNull();
    });
});
