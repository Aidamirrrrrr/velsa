import type { MetadataRoute } from "next";

import type { IndexablePage } from "@/shared/config";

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
