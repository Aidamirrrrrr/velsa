import type { ProductCardProduct } from "@/entities/product";

type Params = Record<string, string | string[] | undefined>;
export const searchSorts = {
    default: "По умолчанию",
    cheaper: "Сначала дешевле",
    dearer: "Сначала дороже",
    name: "По названию",
};
export const searchStocks = { all: "Все товары", in_stock: "В наличии", preorder: "Под заказ" };

export function searchFilters(params: Params) {
    const sort =
        typeof params.sort === "string" && Object.hasOwn(searchSorts, params.sort)
            ? params.sort
            : "default";
    const stock =
        typeof params.stock === "string" && Object.hasOwn(searchStocks, params.stock)
            ? params.stock
            : "all";
    const limit =
        typeof params.limit === "string" && /^[1-9]\d{0,8}$/.test(params.limit)
            ? Number(params.limit)
            : null;
    return { sort, stock, limit };
}
export function searchDisplay(products: ProductCardProduct[], f: ReturnType<typeof searchFilters>) {
    // Сравниваем цены первого размера, который действительно показывается на карточке.
    const price = (p: ProductCardProduct) => p.sizes[0]?.price ?? 0;
    const matches = products.filter(
        (p) =>
            (f.stock === "all" || p.availability === f.stock) && (!f.limit || price(p) <= f.limit),
    );
    if (f.sort === "name") matches.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    if (f.sort === "cheaper" || f.sort === "dearer")
        matches.sort((a, b) => (price(a) - price(b)) * (f.sort === "cheaper" ? 1 : -1));
    return matches;
}
