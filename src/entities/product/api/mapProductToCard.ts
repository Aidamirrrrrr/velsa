import { getProductAvailability } from "../model/availability";
import type { ProductCardCharacteristic, ProductCardProduct } from "../ui/ProductCard";

type ProductCardSource = {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    imageAlt: string | null;
    firmness: string | null;
    heightCm: number | null;
    maxLoadKg: number | null;
    isHit: boolean;
    isNew: boolean;
    stock: number;
    preorder: boolean;
    variants: { size: string; price: number; sortOrder: number }[];
};

const FALLBACK_IMAGE = "/images/catalog/mattress.jpg";

function buildCharacteristics(product: ProductCardSource): ProductCardCharacteristic[] {
    const characteristics: ProductCardCharacteristic[] = [];
    if (product.firmness) {
        characteristics.push({
            icon: "other-rigidity-2",
            label: "Жёсткость",
            value: product.firmness,
        });
    }
    if (product.heightCm) {
        characteristics.push({
            icon: "arrow-up-down-3",
            label: "Высота",
            value: `${product.heightCm} см`,
        });
    }
    if (product.maxLoadKg) {
        characteristics.push({
            icon: "other-kg-2",
            label: "Максимальная нагрузка",
            value: `${product.maxLoadKg} кг`,
        });
    }
    return characteristics;
}

/** Преобразует товар каталога в публичные данные карточки товара. */
export function mapProductToCard(product: ProductCardSource): ProductCardProduct {
    const badges: ProductCardProduct["badges"] = [];
    if (product.isHit) {
        badges.push({ label: "Хит", type: "hit" });
    }
    if (product.isNew) {
        badges.push({ label: "Новинка", type: "new" });
    }

    return {
        id: product.id,
        href: `/product/${product.slug}`,
        name: product.name,
        description: product.description ?? undefined,
        image: {
            src: product.imageUrl ?? FALLBACK_IMAGE,
            alt: product.imageAlt ?? product.name,
        },
        badges: badges.length > 0 ? badges : undefined,
        availability: getProductAvailability(product),
        characteristics: buildCharacteristics(product),
        sizes: [...product.variants]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((variant) => ({
                value: variant.size,
                label: variant.size,
                price: variant.price,
            })),
    };
}
