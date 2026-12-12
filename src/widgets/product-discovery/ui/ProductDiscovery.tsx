"use client";

import { useSyncExternalStore } from "react";

import { useCartStore } from "@/entities/cart";
import { ProductCard, type ProductCardProduct } from "@/entities/product";
import { useFavoritesHydration, useFavoritesStore } from "@/features/toggle-favorite";

import { ProductRow } from "./ProductRow";
import styles from "./ProductDiscovery.module.css";

type DiscoveryProduct = ProductCardProduct & {
    slug: string;
    priceBySize: Record<string, number>;
};

type ProductDiscoveryProps = {
    products: readonly DiscoveryProduct[];
    rowTitle?: string;
    className?: string;
};

function compactCards() {
    return window.matchMedia?.("(max-width: 767px)");
}

function subscribeToWidth(update: () => void) {
    const query = compactCards();
    query?.addEventListener("change", update);
    return () => query?.removeEventListener("change", update);
}

/** Один список сохраняет выбор размера при смене раскладки и не дублирует товары в HTML. */
export function ProductDiscovery({ products, rowTitle, className }: ProductDiscoveryProps) {
    // Пока ширина неизвестна, активная кнопка может сдвинуться между pointerdown и click.
    const isCompact = useSyncExternalStore<boolean | null>(
        subscribeToWidth,
        () => compactCards()?.matches ?? false,
        () => null,
    );
    const addItem = useCartStore((state) => state.addItem);
    const favoriteIds = useFavoritesStore((state) => state.productIds);
    const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
    useFavoritesHydration();

    if (products.length === 0) return null;

    function addProduct(product: DiscoveryProduct, size: string) {
        addItem({
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.priceBySize[size] ?? Object.values(product.priceBySize)[0] ?? 0,
            size,
            imageUrl: product.image.src,
            imageAlt: product.image.alt,
        });
    }

    const items = products.map((product, index) => (
        <li className={styles["discovery__item"]} key={product.id}>
            <ProductCard
                product={product}
                size={isCompact ? "small" : "normal"}
                controlsDisabled={isCompact === null}
                headingLevel={rowTitle ? 3 : 2}
                priority={!rowTitle && index === 0}
                isFavorite={favoriteIds.includes(product.id)}
                onFavoriteToggle={toggleFavorite}
                onAddToCart={(_, size) => addProduct(product, size)}
            />
        </li>
    ));

    if (rowTitle) {
        return (
            <ProductRow title={rowTitle} className={className}>
                {items}
            </ProductRow>
        );
    }

    return (
        <ul className={styles["discovery__list"]} role="list" aria-label="Товары каталога">
            {items}
        </ul>
    );
}
