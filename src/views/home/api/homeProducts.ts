import "server-only";

import { mapProductToCard, type ProductCardProduct } from "@/entities/product";
import { prisma } from "@/shared/api/prisma";

const HOME_PRODUCT_LIMIT = 8;

/** Товары, отмеченные для двух каруселей главной. */
export type HomeProductCarousels = {
    hits: ProductCardProduct[];
    newItems: ProductCardProduct[];
};

/** Загружает с сервера товары для каруселей хитов продаж и новинок. */
export async function getHomeProductCarousels(): Promise<HomeProductCarousels> {
    const [hits, newItems] = await Promise.all([
        prisma.product.findMany({
            where: { isHit: true },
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
                variants: {
                    select: {
                        size: true,
                        price: true,
                        sortOrder: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
            take: HOME_PRODUCT_LIMIT,
        }),
        prisma.product.findMany({
            where: { isNew: true },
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
                variants: {
                    select: {
                        size: true,
                        price: true,
                        sortOrder: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
            take: HOME_PRODUCT_LIMIT,
        }),
    ]);

    return {
        hits: hits.map(mapProductToCard),
        newItems: newItems.map(mapProductToCard),
    };
}
