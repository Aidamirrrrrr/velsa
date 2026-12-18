import { describe, expect, it } from "vitest";
import type { ProductCardProduct } from "@/entities/product";
import { searchDisplay, searchFilters } from "./filters";

function product(
    name: string,
    price: number,
    availability: ProductCardProduct["availability"],
): ProductCardProduct {
    return {
        id: name,
        href: "/product/" + name,
        name,
        availability,
        characteristics: [],
        sizes: [{ value: "S", label: "S", price }],
        image: { src: "/demo", alt: name },
    };
}
describe("Выдача поиска", () => {
    const products = [
        product("В", 40, "out_of_stock"),
        product("А", 60, "in_stock"),
        product("Б", 30, "preorder"),
    ];
    it("использует отображаемую цену, наличие и направление без мутации исходной выдачи", () => {
        const ids = (params: Record<string, string>) =>
            searchDisplay(products, searchFilters(params)).map((p) => p.id);
        expect(ids({ sort: "cheaper" })).toEqual(["Б", "В", "А"]);
        expect(ids({ sort: "dearer", limit: "40" })).toEqual(["В", "Б"]);
        expect(ids({ sort: "name" })).toEqual(["А", "Б", "В"]);
        expect(ids({ stock: "in_stock" })).toEqual(["А"]);
        expect(ids({ stock: "preorder", limit: "29" })).toEqual([]);
        expect(ids({})).toEqual(["В", "А", "Б"]);
    });
    it("не принимает массивы, отрицательные значения и неизвестные варианты", () => {
        expect(
            searchFilters({ stock: "__proto__", sort: ["name", "cheaper"], limit: "-1" }),
        ).toEqual({ sort: "default", stock: "all", limit: null });
    });
});
