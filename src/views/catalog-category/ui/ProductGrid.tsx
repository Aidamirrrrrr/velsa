"use client";

import { useCartStore } from "@/entities/cart";
import { ProductCard } from "@/entities/product";
import { useFavoritesHydration, useFavoritesStore } from "@/features/toggle-favorite";

import type { CatalogProduct } from "../api/catalog";
import styles from "./CatalogCategoryPage.module.css";

type ProductGridProps = {
    products: CatalogProduct[];
};

/**
 * Сетка карточек товаров.
 * Корзина и избранное подключены к общим Zustand-хранилищам.
 */
export function ProductGrid({ products }: ProductGridProps) {
    const addItem = useCartStore((state) => state.addItem);
    const favoriteIds = useFavoritesStore((state) => state.productIds);
    const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
    useFavoritesHydration();

    const productsById = new Map(products.map((product) => [product.id, product]));

    function handleAddToCart(productId: string, size: string) {
        const product = productsById.get(productId);
        if (!product) {
            return;
        }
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

    return (
        <ul className={styles.catalog__grid}>
            {products.map((product) => (
                <li className={styles.catalog__gridItem} key={product.id}>
                    <ProductCard
                        product={product}
                        isFavorite={favoriteIds.includes(product.id)}
                        onFavoriteToggle={toggleFavorite}
                        onAddToCart={handleAddToCart}
                    />
                </li>
            ))}
        </ul>
    );
}
