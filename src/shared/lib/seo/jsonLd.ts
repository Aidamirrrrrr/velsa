import { SITE_DESCRIPTION, SITE_NAME } from "@/shared/config";

import { absoluteUrl } from "./sitemap";

/** JSON-LD `Organization`: контакты не выводятся, пока в конфигурации стоят заглушки. */
export function buildOrganizationJsonLd(siteUrl: string) {
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: SITE_NAME,
        url: absoluteUrl(siteUrl, "/"),
        description: SITE_DESCRIPTION,
    };
}

/** JSON-LD `WebSite` с действием поиска по сайту. */
export function buildWebSiteJsonLd(siteUrl: string) {
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: absoluteUrl(siteUrl, "/"),
        potentialAction: {
            "@type": "SearchAction",
            target: {
                "@type": "EntryPoint",
                urlTemplate: `${siteUrl}/search?q={search_term_string}`,
            },
            "query-input": "required name=search_term_string",
        },
    };
}

/** Сериализует JSON-LD для `script`: `<` экранируется, чтобы текст не закрыл тег. */
export function serializeJsonLd(data: unknown): string {
    return JSON.stringify(data).replace(/</g, "\\u003c");
}
