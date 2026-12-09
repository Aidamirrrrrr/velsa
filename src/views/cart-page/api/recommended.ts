import "server-only";

import { mapProductToCard, type ProductCardProduct } from "@/entities/product";
import { prisma } from "@/shared/api/prisma";

const RECOMMENDED_LIMIT = 8;

/** Хиты продаж для блока «Рекомендуемые товары» в корзине. */
export async function getRecommendedProducts(): Promise<ProductCardProduct[]> {
    const products = await prisma.product.findMany({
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
        take: RECOMMENDED_LIMIT,
    });

    return products.map(mapProductToCard);
}
