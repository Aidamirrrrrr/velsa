"use client";

import { useState } from "react";

import { useCartStore } from "@/entities/cart";
import { ProductCard } from "@/entities/product";

import type { CatalogProduct } from "../api/catalog";
import styles from "./CatalogCategoryPage.module.css";

type ProductGridProps = {
    products: CatalogProduct[];
};

/**
 * Сетка карточек товаров.
 * Корзина подключена к общему Zustand-хранилищу; избранное пока живёт
 * в состоянии страницы и будет сохранено в задаче #22.
 */
export function ProductGrid({ products }: ProductGridProps) {
    const addItem = useCartStore((state) => state.addItem);
    const [favorites, setFavorites] = useState<ReadonlySet<string>>(() => new Set());

    const productsById = new Map(products.map((product) => [product.id, product]));

    function handleFavoriteToggle(productId: string) {
        setFavorites((current) => {
            const next = new Set(current);
            if (next.has(productId)) {
                next.delete(productId);
            } else {
                next.add(productId);
            }
            return next;
        });
    }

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
                        isFavorite={favorites.has(product.id)}
                        onFavoriteToggle={handleFavoriteToggle}
                        onAddToCart={handleAddToCart}
                    />
                </li>
            ))}
        </ul>
    );
}
