import { describe, expect, it } from "vitest";

import type { ProductPageData } from "../api/product";
import { buildProductJsonLd } from "./jsonLd";

const data: ProductPageData = {
    product: {
        id: "product-1",
        slug: "velsa-classic",
        href: "/product/velsa-classic",
        name: "Вельса Классик",
        description: "Матрас на независимом пружинном блоке.",
        image: { src: "/images/catalog/mattress.jpg", alt: "Матрас Вельса" },
        galleryImages: [{ src: "/images/catalog/mattress.jpg", alt: "Матрас Вельса" }],
        layers: [],
        documents: [],
        characteristics: [],
        sizes: [{ value: "80×200", label: "80×200", price: 32_538 }],
        price: 32_538,
        priceBySize: { "80×200": 32_538 },
        availability: "in_stock",
        maxQuantity: 10,
    },
    breadcrumbs: [
        { href: "/", label: "Главная" },
        { href: "/catalog/mattresses", label: "Матрасы" },
        { href: "/product/velsa-classic", label: "Вельса Классик" },
    ],
    similar: [],
};

describe("buildProductJsonLd", () => {
    it("описывает товар, цену и крошки", () => {
        const jsonLd = buildProductJsonLd(data);
        const product = jsonLd["@graph"].find((item) => item["@type"] === "Product");
        const breadcrumbs = jsonLd["@graph"].find((item) => item["@type"] === "BreadcrumbList");

        expect(product).toMatchObject({
            name: "Вельса Классик",
            sku: "product-1",
            offers: { price: 32_538, priceCurrency: "RUB" },
        });
        expect(product?.image).toMatch(/^https?:\/\/.+\/images\/catalog\/mattress\.jpg$/);
        expect(breadcrumbs?.itemListElement).toHaveLength(3);
    });

    it.each([
        ["in_stock", "https://schema.org/InStock"],
        ["preorder", "https://schema.org/PreOrder"],
        ["out_of_stock", "https://schema.org/OutOfStock"],
    ] as const)("передаёт доступность %s", (availability, expected) => {
        const jsonLd = buildProductJsonLd({
            ...data,
            product: { ...data.product, availability },
        });
        const product = jsonLd["@graph"].find((item) => item["@type"] === "Product");

        expect(product?.offers).toMatchObject({ availability: expected });
    });
});
