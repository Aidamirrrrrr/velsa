import "server-only";

import { mapProductToCard, type ProductCardProduct } from "@/entities/product";
import { prisma } from "@/shared/api/prisma";

const MAX_PRODUCT_ID_LENGTH = 64;
const MAX_FAVORITE_COUNT = 100;

export type FavoriteProduct = ProductCardProduct & { slug: string };

/** Очищает список локальных ID и ограничивает объём запроса к каталогу. */
export function normalizeFavoriteProductIds(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    const ids: string[] = [];
    const seen = new Set<string>();

    for (const candidate of value) {
        if (typeof candidate !== "string") {
            continue;
        }

        const id = candidate.trim();
        if (id.length === 0 || id.length > MAX_PRODUCT_ID_LENGTH || seen.has(id)) {
            continue;
        }

        seen.add(id);
        ids.push(id);
        if (ids.length === MAX_FAVORITE_COUNT) {
            break;
        }
    }

    return ids;
}

/** Загружает только существующие товары и возвращает их в порядке списка избранного. */
export async function getFavoriteProducts(value: unknown): Promise<FavoriteProduct[]> {
    const productIds = normalizeFavoriteProductIds(value);
    if (productIds.length === 0) {
        return [];
    }

    const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: {
            id: true,
            slug: true,
            name: true,
            description: true,
            imageUrl: true,
            imageAlt: true,
            firmness: true,
            heightCm: true,
            maxLoadKg: true,
            isHit: true,
            isNew: true,
            stock: true,
            preorder: true,
            variants: { select: { size: true, price: true, sortOrder: true } },
        },
    });
    const productsById = new Map(products.map((product) => [product.id, product] as const));

    return productIds.flatMap((id) => {
        const product = productsById.get(id);
        return product ? [{ ...mapProductToCard(product), slug: product.slug }] : [];
    });
}
