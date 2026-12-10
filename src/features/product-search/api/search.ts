import "server-only";

import { mapProductToCard, type ProductCardProduct } from "@/entities/product";
import { prisma } from "@/shared/api/prisma";

import {
    buildProductSearchWhere,
    normalizeSearchQuery,
    normalizeSearchSuggestionQuery,
} from "../lib/search";

export type ProductSearchData = {
    query: string | null;
    products: ProductCardProduct[];
};

async function findProducts(query: string, take?: number): Promise<ProductCardProduct[]> {
    const products = await prisma.product.findMany({
        where: buildProductSearchWhere(query),
        include: { variants: true },
        ...(take === undefined ? {} : { take }),
    });
    return products.map(mapProductToCard);
}

/** Ищет товары каталога; пустой или неподдерживаемый запрос не обращается к базе. */
export async function getProductSearchResults(
    value: string | string[] | undefined,
): Promise<ProductSearchData> {
    const query = normalizeSearchQuery(value);
    if (!query) {
        return { query: null, products: [] };
    }

    return { query, products: await findProducts(query) };
}

/** Возвращает первые пять совпадений для подсказок, если запрос содержит минимум два символа. */
export async function getProductSearchSuggestions(
    value: string | string[] | undefined,
): Promise<ProductSearchData> {
    const query = normalizeSearchSuggestionQuery(value);
    if (!query) {
        return { query: null, products: [] };
    }

    return { query, products: await findProducts(query, 5) };
}
