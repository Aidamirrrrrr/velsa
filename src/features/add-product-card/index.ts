"use client";
import { useCartStore } from "@/entities/cart";
import type { ProductCardProduct } from "@/entities/product";

/** Общий контракт карточки: работаем с конкретным размером, не подставляем цену другого. */
export function useAddProductCard() {
    const add = useCartStore((state) => state.addItem);
    return (
        product: ProductCardProduct & { slug?: string; priceBySize?: Record<string, number> },
        size: string,
    ) => {
        const variant = product.sizes.find((item) => item.value === size);
        if (!variant || product.availability === "out_of_stock") return 0;
        const slug = product.slug ?? product.href.replace(/^\/product\//, "");
        if (!slug || slug.includes("/")) return 0;
        const price = product.priceBySize?.[size] ?? variant.price;
        if (!Number.isSafeInteger(price) || price < 0) return 0;
        return add({
            productId: product.id,
            slug,
            name: product.name,
            price,
            size: variant.value,
            imageUrl: product.image.src,
            imageAlt: product.image.alt,
        });
    };
}
