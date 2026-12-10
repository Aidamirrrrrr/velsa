import { describe, expect, it } from "vitest";

import type { CatalogPageData } from "../api/catalog";
import { buildCatalogJsonLd } from "./jsonLd";

type JsonLdGraph = {
    "@graph": [
        {
            "@type": string;
            itemListElement: { position: number; name: string; item?: string }[];
        },
        {
            "@type": string;
            name?: string;
            mainEntity: {
                numberOfItems: number;
                itemListElement: { position: number; name: string }[];
            };
        },
    ];
};

const data: CatalogPageData = {
    category: {
        id: "cat-1",
        slug: "mattresses",
        name: "Матрасы",
        description: "Пружинные и беспружинные матрасы.",
        seoTitle: "Матрасы — купить в Velsa",
        seoDescription: "Каталог матрасов Velsa.",
    },
    rootSlug: "mattresses",
    breadcrumbs: [
        { href: "/", label: "Главная" },
        { href: "/catalog/mattresses", label: "Матрасы" },
    ],
    tabs: [],
    products: [
        {
            id: "product-1",
            slug: "velsa-classic",
            href: "/product/velsa-classic",
            name: "Вельса Классик",
            image: { src: "/images/catalog/mattress.jpg", alt: "Матрас" },
            availability: "in_stock",
            characteristics: [],
            sizes: [{ value: "160×200", label: "160×200", price: 32540 }],
            priceBySize: { "160×200": 32540 },
        },
    ],
    total: 13,
    page: 2,
    pageCount: 2,
    sort: "popular",
    filters: { minPrice: undefined, maxPrice: undefined, firmness: [], size: [] },
    facets: { firmness: [], size: [] },
};

describe("buildCatalogJsonLd", () => {
    it("строит хлебные крошки с абсолютными адресами", () => {
        const graph = (buildCatalogJsonLd(data) as unknown as JsonLdGraph)["@graph"];
        const breadcrumbs = graph[0];

        expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
        expect(breadcrumbs.itemListElement).toHaveLength(2);
        expect(breadcrumbs.itemListElement[0]).toMatchObject({
            position: 1,
            name: "Главная",
        });
        expect(breadcrumbs.itemListElement[1].item).toMatch(/\/catalog\/mattresses$/);
    });

    it("описывает страницу коллекции и товары со сквозной нумерацией", () => {
        const graph = (buildCatalogJsonLd(data) as unknown as JsonLdGraph)["@graph"];
        const collection = graph[1];

        expect(collection["@type"]).toBe("CollectionPage");
        expect(collection.name).toBe("Матрасы");
        expect(collection.mainEntity.numberOfItems).toBe(13);
        expect(collection.mainEntity.itemListElement[0]).toMatchObject({
            "@type": "ListItem",
            position: 21,
            name: "Вельса Классик",
        });
    });
});
