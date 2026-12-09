import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
    CatalogCategoryPage,
    getCatalogPage,
    getCategorySummary,
    parseCatalogPage,
    parseCatalogSort,
} from "@/views/catalog-category";

type CatalogSearchParams = {
    sort?: string | string[];
    page?: string | string[];
    minPrice?: string | string[];
    maxPrice?: string | string[];
    firmness?: string | string[];
    size?: string | string[];
};

type CatalogPageProps = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<CatalogSearchParams>;
};

/** Метаданные категории: SEO-поля из базы и canonical без служебных параметров. */
export async function generateMetadata({
    params,
    searchParams,
}: CatalogPageProps): Promise<Metadata> {
    const { slug } = await params;
    const category = await getCategorySummary(slug);

    if (!category) {
        return {
            title: "Категория не найдена",
            robots: { index: false, follow: false },
        };
    }

    const page = parseCatalogPage((await searchParams).page);
    const canonical = page > 1 ? `/catalog/${slug}?page=${page}` : `/catalog/${slug}`;
    const title = category.seoTitle ?? `${category.name} — купить в Velsa`;
    const description =
        category.seoDescription ??
        category.description ??
        `${category.name} в интернет-магазине Velsa.`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            type: "website",
            title,
            description,
            url: canonical,
            images: [{ url: "/images/catalog/mattress.jpg", alt: category.name }],
        },
    };
}

/**
 * Страница категории каталога.
 * Рендерится на сервере: товары, сортировка и пагинация доступны без JavaScript,
 * а данные приходят из Prisma на каждом запросе.
 */
export default async function CatalogCategoryRoute({ params, searchParams }: CatalogPageProps) {
    const { slug } = await params;
    const query = await searchParams;

    const data = await getCatalogPage(slug, {
        sort: parseCatalogSort(query.sort),
        page: parseCatalogPage(query.page),
        filters: query,
    });

    if (!data) {
        notFound();
    }

    return <CatalogCategoryPage data={data} />;
}
