"use client";

import { useCartStore } from "@/entities/cart";
import { ProductCard } from "@/entities/product";
import { useFavoritesHydration, useFavoritesStore } from "@/features/toggle-favorite";

import type { SimilarProduct } from "../api/product";
import styles from "./ProductPage.module.css";

type SimilarProductsProps = {
    products: SimilarProduct[];
};

/**
 * Похожие товары: карточки каталога с общим состоянием корзины и избранного.
 */
export function SimilarProducts({ products }: SimilarProductsProps) {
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

    if (products.length === 0) {
        return null;
    }

    return (
        <section className={styles["similar"]} aria-labelledby="similar-title">
            <h2 className={styles["similar__title"]} id="similar-title">
                Похожие товары
            </h2>
            <ul className={styles["similar__grid"]}>
                {products.map((product) => (
                    <li className={styles["similar__item"]} key={product.id}>
                        <ProductCard
                            product={product}
                            isFavorite={favoriteIds.includes(product.id)}
                            onFavoriteToggle={toggleFavorite}
                            onAddToCart={handleAddToCart}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}
