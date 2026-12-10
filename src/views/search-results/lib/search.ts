import type { Prisma } from "@/generated/prisma/client";

export const MAX_SEARCH_QUERY_LENGTH = 100;

/** Подготавливает одиночный поисковый параметр, отклоняя пустые и повторные значения. */
export function normalizeSearchQuery(value: string | string[] | undefined): string | null {
    if (typeof value !== "string") {
        return null;
    }

    const query = Array.from(value.trim()).slice(0, MAX_SEARCH_QUERY_LENGTH).join("").trim();
    return query || null;
}

/** Создаёт Prisma-фильтр из текстовых полей товара и имени его категории. */
export function buildProductSearchWhere(query: string): Prisma.ProductWhereInput {
    return {
        OR: [
            { name: { contains: query } },
            { description: { contains: query } },
            { firmness: { contains: query } },
            { category: { is: { name: { contains: query } } } },
        ],
    };
}
