import { SITE_URL } from "@/shared/config";

import type { CatalogPageData } from "../api/catalog";
import { CATALOG_PAGE_SIZE } from "../config/catalog";

/** Структурированные данные страницы категории в формате schema.org. */
export function buildCatalogJsonLd(data: CatalogPageData) {
    const pageUrl = `${SITE_URL}/catalog/${data.category.slug}`;

    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                itemListElement: data.breadcrumbs.map((item, index) => ({
                    "@type": "ListItem",
                    position: index + 1,
                    name: item.label,
                    item: `${SITE_URL}${item.href}`,
                })),
            },
            {
                "@type": "CollectionPage",
                name: data.category.name,
                description: data.category.description ?? undefined,
                url: pageUrl,
                mainEntity: {
                    "@type": "ItemList",
                    numberOfItems: data.total,
                    itemListElement: data.products.map((product, index) => ({
                        "@type": "ListItem",
                        position: (data.page - 1) * CATALOG_PAGE_SIZE + index + 1,
                        name: product.name,
                        url: `${SITE_URL}${product.href}`,
                    })),
                },
            },
        ],
    };
}
