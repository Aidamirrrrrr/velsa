import "server-only";

import type { ProductCardCharacteristic, ProductCardProduct } from "@/entities/product";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/shared/api/prisma";

import { CATALOG_PAGE_SIZE, type CatalogSort } from "../config/catalog";
import type { BreadcrumbItem } from "../lib/catalog";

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
};

const SORT_ORDERS: Record<CatalogSort, Prisma.ProductOrderByWithRelationInput[]> = {
    popular: [{ isHit: "desc" }, { createdAt: "desc" }],
    "price-asc": [{ price: "asc" }, { createdAt: "desc" }],
    "price-desc": [{ price: "desc" }, { createdAt: "desc" }],
    new: [{ isNew: "desc" }, { createdAt: "desc" }],
};

const FALLBACK_IMAGE = "/images/catalog/mattress.jpg";

/** Собирает характеристики карточки из атрибутов товара. */
function buildCharacteristics(product: {
    firmness: string | null;
    heightCm: number | null;
    maxLoadKg: number | null;
}): ProductCardCharacteristic[] {
    const characteristics: ProductCardCharacteristic[] = [];
    if (product.firmness) {
        characteristics.push({
            icon: "other-rigidity-2",
            label: "Жёсткость",
            value: product.firmness,
        });
    }
    if (product.heightCm) {
        characteristics.push({
            icon: "arrow-up-down-3",
            label: "Высота",
            value: `${product.heightCm} см`,
        });
    }
    if (product.maxLoadKg) {
        characteristics.push({
            icon: "other-kg-2",
            label: "Максимальная нагрузка",
            value: `${product.maxLoadKg} кг`,
        });
    }
    return characteristics;
}

type ProductForCatalog = Prisma.ProductGetPayload<{ include: { variants: true } }>;

/** Преобразует товар из базы в данные карточки и корзины. */
function mapProduct(product: ProductForCatalog): CatalogProduct {
    const variants = [...product.variants].sort((a, b) => a.sortOrder - b.sortOrder);
    const priceBySize: Record<string, number> = {};
    for (const variant of variants) {
        priceBySize[variant.size] = variant.price;
    }

    const badges: ProductCardProduct["badges"] = [];
    if (product.isHit) {
        badges.push({ label: "Хит", type: "hit" });
    }
    if (product.isNew) {
        badges.push({ label: "Новинка", type: "new" });
    }

    return {
        id: product.id,
        slug: product.slug,
        href: `/product/${product.slug}`,
        name: product.name,
        description: product.description ?? undefined,
        image: {
            src: product.imageUrl ?? FALLBACK_IMAGE,
            alt: product.imageAlt ?? product.name,
        },
        badges: badges.length > 0 ? badges : undefined,
        characteristics: buildCharacteristics(product),
        sizes: variants.map((variant) => ({
            value: variant.size,
            label: variant.size,
            price: variant.price,
        })),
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
    options: { sort: CatalogSort; page: number },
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
    const where: Prisma.ProductWhereInput = { categoryId: { in: categoryIds } };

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
    };
}
