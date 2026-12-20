import type { MetadataRoute } from "next";

import type { IndexablePage } from "@/shared/config";

import { DISALLOWED_PATHS } from "./crawlerPolicy";

/** Предел адресов в одном файле sitemap по протоколу sitemaps.org. */
export const MAX_SITEMAP_URLS = 50_000;

/** Абсолютный адрес страницы: корень сайта без завершающего слэша плюс путь. */
export function absoluteUrl(siteUrl: string, path: string): string {
    return path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`;
}

/** Строит sitemap только из страниц реестра. */
export function buildSitemap(
    siteUrl: string,
    pages: readonly IndexablePage[],
): MetadataRoute.Sitemap {
    return pages.map((page) => ({
        url: absoluteUrl(siteUrl, page.path),
        changeFrequency: page.changeFrequency,
        priority: page.priority,
    }));
}

/** Запись каталога из базы данных: товар или категория. */
export type CatalogSitemapSource = { slug: string; updatedAt: Date };

/** Записи sitemap для страниц каталога; slug кодируется для безопасной подстановки в путь. */
export function buildCatalogSitemap(
    siteUrl: string,
    section: "product" | "catalog",
    items: readonly CatalogSitemapSource[],
    options: {
        changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
        priority: number;
    },
): MetadataRoute.Sitemap {
    return items.map((item) => ({
        url: absoluteUrl(siteUrl, `/${section}/${encodeURIComponent(item.slug)}`),
        lastModified: item.updatedAt,
        changeFrequency: options.changeFrequency,
        priority: options.priority,
    }));
}

/** Закрытые пути карты сайта: политика robots плюс страница результатов поиска. */
const SITEMAP_BLOCKED_PATHS = [...DISALLOWED_PATHS, "/search"];

function isDisallowed(siteUrl: string, url: string): boolean {
    const path = url.slice(siteUrl.length);
    return SITEMAP_BLOCKED_PATHS.some((blocked) => {
        const root = blocked.endsWith("/") ? blocked.slice(0, -1) : blocked;
        return path === root || path.startsWith(`${root}/`) || path.startsWith(`${root}?`);
    });
}

/**
 * Объединяет наборы записей: убирает закрытые пути и повторы (при совпадении остаётся
 * приоритет реестра, недостающая дата берётся из каталога), сортирует по адресу. Если адресов больше предела, выбрасывает ошибку,
 * чтобы не отдавать усечённую карту.
 */
export function mergeSitemaps(
    siteUrl: string,
    ...groups: readonly MetadataRoute.Sitemap[]
): MetadataRoute.Sitemap {
    const seen = new Map<string, MetadataRoute.Sitemap[number]>();
    for (const entry of groups.flat()) {
        if (isDisallowed(siteUrl, entry.url)) continue;
        const first = seen.get(entry.url);
        if (!first) seen.set(entry.url, entry);
        else if (first.lastModified === undefined && entry.lastModified !== undefined) {
            seen.set(entry.url, { ...first, lastModified: entry.lastModified });
        }
    }
    if (seen.size > MAX_SITEMAP_URLS) {
        throw new Error(
            `В sitemap ${seen.size} адресов, предел ${MAX_SITEMAP_URLS}: нужен индекс sitemap`,
        );
    }
    return [...seen.values()].sort((a, b) => a.url.localeCompare(b.url));
}
