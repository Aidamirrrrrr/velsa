import "server-only";

import {
    getMaxPurchasableQuantity,
    getProductAvailability,
    mapProductToCard,
    type ProductAvailability,
    type ProductCardProduct,
} from "@/entities/product";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/shared/api/prisma";

/** Элемент хлебных крошек страницы товара. */
export type ProductBreadcrumb = {
    href: string;
    label: string;
};

/** Товар в блоке «Похожие товары». */
export type SimilarProduct = ProductCardProduct & {
    slug: string;
    priceBySize: Record<string, number>;
};

/** Данные страницы товара для серверного рендеринга. */
export type ProductPageData = {
    product: ProductCardProduct & {
        slug: string;
        price: number;
        priceBySize: Record<string, number>;
        galleryImages: { src: string; alt: string }[];
        availability: ProductAvailability;
        maxQuantity: number;
        layers: {
            id: string;
            name: string;
            description: string;
            imageUrl: string;
            imageAlt: string;
        }[];
        documents: { label: string; url: string }[];
    };
    breadcrumbs: ProductBreadcrumb[];
    similar: SimilarProduct[];
};

/** Краткие данные товара для метаданных страницы. */
export type ProductSummary = {
    slug: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    imageAlt: string | null;
    price: number;
};

type ProductRecord = Prisma.ProductGetPayload<{
    include: {
        variants: true;
        images: true;
        layers: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] };
        documents: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] };
        category: { include: { parent: true } };
    };
}>;

const SIMILAR_LIMIT = 4;

function buildPriceBySize(product: { variants: { size: string; price: number }[] }) {
    const priceBySize: Record<string, number> = {};
    for (const variant of product.variants) {
        priceBySize[variant.size] = variant.price;
    }
    return priceBySize;
}

function mapProduct(product: ProductRecord): ProductPageData["product"] {
    const priceBySize = buildPriceBySize(product);
    const card = mapProductToCard(product);

    return {
        ...card,
        slug: product.slug,
        price: card.sizes[0]?.price ?? product.price,
        priceBySize,
        layers: product.layers.map(({ id, name, description, imageUrl, imageAlt }) => ({
            id,
            name,
            description,
            imageUrl,
            imageAlt,
        })),
        documents: product.documents.map(({ label, url }) => ({ label, url })),
        galleryImages: [
            card.image,
            ...product.images.map((image) => ({
                src: image.url,
                alt: image.alt.trim() || card.image.alt,
            })),
        ],
        availability: getProductAvailability(product),
        maxQuantity: getMaxPurchasableQuantity(product),
    };
}

function buildBreadcrumbs(product: ProductRecord): ProductBreadcrumb[] {
    const { category } = product;
    const parent = category.parent;

    return [
        { href: "/", label: "Главная" },
        ...(parent ? [{ href: `/catalog/${parent.slug}`, label: parent.name }] : []),
        { href: `/catalog/${category.slug}`, label: category.name },
        { href: `/product/${product.slug}`, label: product.name },
    ];
}

/** Загружает только данные для `generateMetadata`, без похожих товаров. */
export async function getProductSummary(slug: string): Promise<ProductSummary | null> {
    return prisma.product.findUnique({
        where: { slug },
        select: {
            slug: true,
            name: true,
            description: true,
            imageUrl: true,
            imageAlt: true,
            price: true,
        },
    });
}

/**
 * Загружает страницу товара: сам товар с размерами и категорией,
 * хлебные крошки и до четырёх товаров той же категории.
 *
 * Возвращает `null`, если товара с таким адресом нет.
 */
export async function getProductPage(slug: string): Promise<ProductPageData | null> {
    const product = await prisma.product.findUnique({
        where: { slug },
        include: {
            variants: { orderBy: { sortOrder: "asc" } },
            images: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
            layers: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
            documents: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
            category: { include: { parent: true } },
        },
    });

    if (!product) {
        return null;
    }

    const similar = await prisma.product.findMany({
        where: { categoryId: product.categoryId, id: { not: product.id } },
        include: { variants: { orderBy: { sortOrder: "asc" } } },
        orderBy: [{ isHit: "desc" }, { createdAt: "desc" }],
        take: SIMILAR_LIMIT,
    });

    return {
        product: mapProduct(product),
        breadcrumbs: buildBreadcrumbs(product),
        similar: similar.map((item) => ({
            ...mapProductToCard(item),
            slug: item.slug,
            priceBySize: buildPriceBySize(item),
        })),
    };
}
