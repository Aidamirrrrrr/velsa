import { SITE_URL } from "@/shared/config";

export type BreadcrumbLink = { href: string; label: string };

function absolute(path: string): string {
    return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

/** JSON-LD `BreadcrumbList` текстовой страницы с абсолютными адресами. */
export function buildBreadcrumbJsonLd(items: readonly BreadcrumbLink[]) {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.label,
            item: absolute(item.href),
        })),
    };
}

export { serializeJsonLd } from "@/shared/lib/seo";
