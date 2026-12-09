import "server-only";

import { mapProductToCard, type ProductCardProduct } from "@/entities/product";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/shared/api/prisma";

import { CATALOG_PAGE_SIZE, type CatalogSort } from "../config/catalog";
import {
    parseCatalogFilters,
    type BreadcrumbItem,
    type CatalogFilterParams,
    type CatalogFilters,
} from "../lib/catalog";

/** Товар каталога: данные карточки плюс сведения для корзины. */
export type CatalogProduct = ProductCardProduct & {
    slug: string;
    /** Числовая цена каждого размера для добавления в корзину. */
    priceBySize: Record<string, number>;
};

/** Данные страницы категории для серверного рендеринга. */
export type CatalogPageData = {
    category: {
        id: string;
        slug: string;
        name: string;
        description: string | null;
        seoTitle: string | null;
        seoDescription: string | null;
    };
    /** Корневая категория: для подкатегории это её родитель. */
    rootSlug: string;
    breadcrumbs: BreadcrumbItem[];
    tabs: { href: string; label: string; current: boolean }[];
    products: CatalogProduct[];
    total: number;
    page: number;
    pageCount: number;
    sort: CatalogSort;
    filters: CatalogFilters;
    facets: { firmness: string[]; size: string[] };
};

const SORT_ORDERS: Record<CatalogSort, Prisma.ProductOrderByWithRelationInput[]> = {
    popular: [{ isHit: "desc" }, { createdAt: "desc" }],
    "price-asc": [{ price: "asc" }, { createdAt: "desc" }],
    "price-desc": [{ price: "desc" }, { createdAt: "desc" }],
    new: [{ isNew: "desc" }, { createdAt: "desc" }],
};

type ProductForCatalog = Prisma.ProductGetPayload<{ include: { variants: true } }>;

/** Добавляет к данным карточки цену по каждому размеру для корзины. */
function mapProduct(product: ProductForCatalog): CatalogProduct {
    const priceBySize: Record<string, number> = {};
    for (const variant of product.variants) {
        priceBySize[variant.size] = variant.price;
    }

    return {
        ...mapProductToCard(product),
        slug: product.slug,
        priceBySize,
    };
}

/** Краткие данные категории для метаданных страницы. */
export type CategorySummary = {
    slug: string;
    name: string;
    description: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
};

/**
 * Загружает только данные категории для `generateMetadata`.
 * Отдельный запрос не тянет товары и подкатегории, которые нужны самой странице.
 */
export async function getCategorySummary(slug: string): Promise<CategorySummary | null> {
    return prisma.category.findUnique({
        where: { slug },
        select: {
            slug: true,
            name: true,
            description: true,
            seoTitle: true,
            seoDescription: true,
        },
    });
}

/**
 * Загружает страницу категории: саму категорию, подкатегории, хлебные крошки
 * и страницу товаров с учётом сортировки и пагинации.
 *
 * Возвращает `null`, если категории с таким адресом нет.
 */
export async function getCatalogPage(
    slug: string,
    options: { sort: CatalogSort; page: number; filters?: CatalogFilterParams },
): Promise<CatalogPageData | null> {
    const category = await prisma.category.findUnique({
        where: { slug },
        include: {
            children: { orderBy: { sortOrder: "asc" } },
            parent: {
                include: { children: { orderBy: { sortOrder: "asc" } } },
            },
        },
    });

    if (!category) {
        return null;
    }

    const categoryIds = [category.id, ...category.children.map((child) => child.id)];
    const categoryWhere: Prisma.ProductWhereInput = { categoryId: { in: categoryIds } };
    const [firmnessRows, sizeRows] = await Promise.all([
        prisma.product.groupBy({
            by: ["firmness"],
            where: { ...categoryWhere, firmness: { not: null } },
            orderBy: { firmness: "asc" },
        }),
        prisma.productVariant.groupBy({
            by: ["size"],
            where: { product: { categoryId: { in: categoryIds } } },
            orderBy: { size: "asc" },
        }),
    ]);
    const facets = {
        firmness: firmnessRows.flatMap((row) => (row.firmness ? [row.firmness] : [])),
        size: sizeRows.map((row) => row.size),
    };
    const filters = parseCatalogFilters(options.filters ?? {}, facets);
    const where: Prisma.ProductWhereInput = { ...categoryWhere };

    if (filters.firmness.length > 0) {
        where.firmness = { in: filters.firmness };
    }

    const variantWhere: Prisma.ProductVariantWhereInput = {};
    if (filters.size.length > 0) {
        variantWhere.size = { in: filters.size };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        variantWhere.price = {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
        };
    }
    if (Object.keys(variantWhere).length > 0) {
        where.variants = { some: variantWhere };
    }

    const total = await prisma.product.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE));
    const page = Math.min(Math.max(1, options.page), pageCount);
    const products = await prisma.product.findMany({
        where,
        include: { variants: true },
        orderBy: SORT_ORDERS[options.sort],
        skip: (page - 1) * CATALOG_PAGE_SIZE,
        take: CATALOG_PAGE_SIZE,
    });

    const root = category.parent ?? category;
    const tabs = [
        {
            href: `/catalog/${root.slug}`,
            label: "Все",
            current: category.id === root.id,
        },
        ...root.children.map((child) => ({
            href: `/catalog/${child.slug}`,
            label: child.name,
            current: child.id === category.id,
        })),
    ];

    const breadcrumbs: BreadcrumbItem[] = [
        { href: "/", label: "Главная" },
        ...(category.parent
            ? [{ href: `/catalog/${category.parent.slug}`, label: category.parent.name }]
            : []),
        { href: `/catalog/${category.slug}`, label: category.name },
    ];

    return {
        category: {
            id: category.id,
            slug: category.slug,
            name: category.name,
            description: category.description,
            seoTitle: category.seoTitle,
            seoDescription: category.seoDescription,
        },
        rootSlug: root.slug,
        breadcrumbs,
        tabs,
        products: products.map(mapProduct),
        total,
        page,
        pageCount,
        sort: options.sort,
        filters,
        facets,
    };
}
