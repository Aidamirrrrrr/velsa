import type { ProductAvailability } from "@/entities/product";
import { SITE_URL } from "@/shared/config";

import type { ProductPageData } from "../api/product";

const SCHEMA_AVAILABILITY: Record<ProductAvailability, string> = {
    in_stock: "https://schema.org/InStock",
    preorder: "https://schema.org/PreOrder",
    out_of_stock: "https://schema.org/OutOfStock",
};

function absoluteUrl(path: string): string {
    return path.startsWith("http") ? path : `${SITE_URL}${path}`;
}

/** Структурированные данные страницы товара в формате schema.org. */
export function buildProductJsonLd(data: ProductPageData) {
    const pageUrl = `${SITE_URL}/product/${data.product.slug}`;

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
                "@type": "Product",
                name: data.product.name,
                description: data.product.description,
                image: absoluteUrl(data.product.image.src),
                sku: data.product.id,
                url: pageUrl,
                offers: {
                    "@type": "Offer",
                    price: data.product.price,
                    priceCurrency: "RUB",
                    availability: SCHEMA_AVAILABILITY[data.product.availability],
                    url: pageUrl,
                },
            },
        ],
    };
}
