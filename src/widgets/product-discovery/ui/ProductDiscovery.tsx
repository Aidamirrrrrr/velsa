"use client";

import { useSyncExternalStore } from "react";

import { CompareButton } from "@/features/compare";
import { useAddProductCard } from "@/features/add-product-card";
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
    listLabel?: string;
    hideInactiveActions?: boolean;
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
export function ProductDiscovery({
    products,
    rowTitle,
    className,
    listLabel = "Товары каталога",
    hideInactiveActions = false,
}: ProductDiscoveryProps) {
    // Пока ширина неизвестна, активная кнопка может сдвинуться между pointerdown и click.
    const isCompact = useSyncExternalStore<boolean | null>(
        subscribeToWidth,
        () => compactCards()?.matches ?? false,
        () => null,
    );
    const addProduct = useAddProductCard();
    const favoriteIds = useFavoritesStore((state) => state.productIds);
    const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
    useFavoritesHydration();

    if (products.length === 0) return null;

    const items = products.map((product, index) => (
        <li className={styles["discovery__item"]} key={product.id}>
            <ProductCard
                product={product}
                comparison={<CompareButton productId={product.id} compact />}
                size={isCompact ? "small" : "normal"}
                showActions={!hideInactiveActions || isCompact !== null}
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
        <ul className={styles["discovery__list"]} role="list" aria-label={listLabel}>
            {items}
        </ul>
    );
}
