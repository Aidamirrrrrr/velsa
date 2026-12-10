import "server-only";

import { mapProductToCard, type ProductCardProduct } from "@/entities/product";
import { prisma } from "@/shared/api/prisma";

import { buildProductSearchWhere, normalizeSearchQuery } from "../lib/search";

export type SearchResultsData = {
    query: string | null;
    products: ProductCardProduct[];
};

/** Ищет товары каталога; пустой или неподдерживаемый запрос не обращается к базе. */
export async function getSearchResults(
    value: string | string[] | undefined,
): Promise<SearchResultsData> {
    const query = normalizeSearchQuery(value);
    if (!query) {
        return { query: null, products: [] };
    }

    const products = await prisma.product.findMany({
        where: buildProductSearchWhere(query),
        include: { variants: true },
    });

    return { query, products: products.map(mapProductToCard) };
}
