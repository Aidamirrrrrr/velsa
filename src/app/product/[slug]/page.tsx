import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getProductPage, getProductSummary, ProductPage } from "@/views/product-page";

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

/** Метаданные товара: название, описание, canonical и Open Graph. */
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
    const { slug } = await params;
    const product = await getProductSummary(slug);

    if (!product) {
        return {
            title: "Товар не найден",
            robots: { index: false, follow: false },
        };
    }

    const canonical = `/product/${product.slug}`;
    const title = `${product.name} — купить в Velsa`;
    const description =
        product.description ?? `${product.name} в интернет-магазине Velsa. Доставка по России.`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: {
            type: "website",
            title,
            description,
            url: canonical,
            images: [
                {
                    url: product.imageUrl ?? "/images/catalog/mattress.jpg",
                    alt: product.imageAlt ?? product.name,
                },
            ],
        },
    };
}

/**
 * Страница товара.
 * Данные читаются из Prisma на сервере, поэтому цена, размеры и описание
 * доступны без клиентского JavaScript.
 */
export default async function ProductRoute({ params }: ProductPageProps) {
    const { slug } = await params;
    const data = await getProductPage(slug);

    if (!data) {
        notFound();
    }

    return <ProductPage data={data} />;
}
