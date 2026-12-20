import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { INDEXABLE_PAGES, SITE_URL } from "@/shared/config";
import { prisma } from "@/shared/api/prisma";
import {
    MAX_SITEMAP_URLS,
    buildCatalogSitemap,
    buildSitemap,
    mergeSitemaps,
} from "@/shared/lib/seo";

/**
 * Карта сайта: страницы реестра, категории и товары из базы данных.
 * Строится на запрос, чтобы новые товары появлялись без пересборки; только чтение.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    await connection();
    const [categories, products] = await Promise.all([
        prisma.category.findMany({
            select: { slug: true, updatedAt: true },
            orderBy: { slug: "asc" },
            take: MAX_SITEMAP_URLS + 1,
        }),
        prisma.product.findMany({
            select: { slug: true, updatedAt: true },
            orderBy: { slug: "asc" },
            take: MAX_SITEMAP_URLS + 1,
        }),
    ]);

    return mergeSitemaps(
        SITE_URL,
        buildSitemap(SITE_URL, INDEXABLE_PAGES),
        buildCatalogSitemap(SITE_URL, "catalog", categories, {
            changeFrequency: "weekly",
            priority: 0.7,
        }),
        buildCatalogSitemap(SITE_URL, "product", products, {
            changeFrequency: "weekly",
            priority: 0.6,
        }),
    );
}
