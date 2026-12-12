"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { useCartStore } from "@/entities/cart";
import { ProductCard } from "@/entities/product";
import { useFavoritesHydration, useFavoritesStore } from "@/features/toggle-favorite";
import { Breadcrumbs } from "@/shared/ui";

import type { FavoriteProduct } from "../api/products";
import styles from "./FavoritesPage.module.css";

type FavoritesResponse = { products: FavoriteProduct[] };

type LoadState = "idle" | "loading" | "ready" | "error";

const title = "Избранные товары";
const breadcrumbs = [
    { href: "/", label: "Главная" },
    { href: "/favorites", label: title },
];

const compactCards =
    typeof window === "undefined" ? undefined : window.matchMedia?.("(max-width: 767px)");

function subscribeToCardSize(onChange: () => void) {
    compactCards?.addEventListener("change", onChange);
    return () => compactCards?.removeEventListener("change", onChange);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isFavoriteProduct(value: unknown): value is FavoriteProduct {
    if (!isRecord(value) || !isRecord(value.image)) {
        return false;
    }

    const availability = value.availability;
    const sizes = value.sizes;
    const characteristics = value.characteristics;
    const badges = value.badges;

    return (
        typeof value.id === "string" &&
        typeof value.slug === "string" &&
        typeof value.href === "string" &&
        typeof value.name === "string" &&
        (value.description === undefined || typeof value.description === "string") &&
        typeof value.image.src === "string" &&
        typeof value.image.alt === "string" &&
        (availability === "in_stock" ||
            availability === "out_of_stock" ||
            availability === "preorder") &&
        Array.isArray(characteristics) &&
        characteristics.every(
            (item) =>
                isRecord(item) &&
                typeof item.icon === "string" &&
                typeof item.label === "string" &&
                typeof item.value === "string",
        ) &&
        (badges === undefined ||
            (Array.isArray(badges) &&
                badges.every(
                    (item) =>
                        isRecord(item) &&
                        typeof item.label === "string" &&
                        (item.type === "hit" || item.type === "new"),
                ))) &&
        Array.isArray(sizes) &&
        sizes.every(
            (item) =>
                isRecord(item) &&
                typeof item.value === "string" &&
                typeof item.label === "string" &&
                typeof item.price === "number" &&
                Number.isFinite(item.price),
        )
    );
}

function isFavoritesResponse(value: unknown): value is FavoritesResponse {
    return (
        isRecord(value) && Array.isArray(value.products) && value.products.every(isFavoriteProduct)
    );
}

/** Список избранных товаров с общей моделью избранного и корзины. */
export function FavoritesPage() {
    const isCompact = useSyncExternalStore(
        subscribeToCardSize,
        () => compactCards?.matches ?? false,
        () => false,
    );
    const productIds = useFavoritesStore((state) => state.productIds);
    const hasHydrated = useFavoritesStore((state) => state.hasHydrated);
    const removeFavorite = useFavoritesStore((state) => state.removeFavorite);
    const addItem = useCartStore((state) => state.addItem);
    const [products, setProducts] = useState<FavoriteProduct[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("idle");
    const [completedIdsKey, setCompletedIdsKey] = useState<string | null>(null);
    const [requestNumber, setRequestNumber] = useState(0);
    const idsKey = JSON.stringify(productIds);

    useFavoritesHydration();

    useEffect(() => {
        if (!hasHydrated) {
            return;
        }

        if (productIds.length === 0) {
            return;
        }

        const controller = new AbortController();

        async function loadProducts() {
            try {
                const response = await fetch("/api/favorites/products", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ productIds }),
                    signal: controller.signal,
                });
                if (!response.ok) {
                    throw new Error("Не удалось загрузить список избранного.");
                }

                const payload: unknown = await response.json();
                if (!isFavoritesResponse(payload)) {
                    throw new Error("Ответ со списком избранного имеет неверный формат.");
                }

                setProducts(payload.products);
                setLoadState("ready");
                setCompletedIdsKey(idsKey);
            } catch {
                if (!controller.signal.aborted) {
                    setLoadState("error");
                    setCompletedIdsKey(idsKey);
                }
            }
        }

        void loadProducts();
        return () => controller.abort();
    }, [hasHydrated, idsKey, productIds, requestNumber]);

    const visibleProducts = products.filter((product) => productIds.includes(product.id));

    function handleAddToCart(product: FavoriteProduct, size: string) {
        const variant = product.sizes.find((option) => option.value === size);
        if (!variant || product.availability === "out_of_stock") {
            return;
        }

        addItem({
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: variant.price,
            size,
            imageUrl: product.image.src,
            imageAlt: product.image.alt,
        });
    }

    const isHydrating =
        !hasHydrated ||
        (loadState === "loading" && productIds.length > 0) ||
        (productIds.length > 0 && completedIdsKey !== idsKey && visibleProducts.length === 0);
    const isLoadError =
        hasHydrated &&
        productIds.length > 0 &&
        loadState === "error" &&
        completedIdsKey === idsKey &&
        visibleProducts.length === 0;
    const isEmpty =
        hasHydrated &&
        visibleProducts.length === 0 &&
        (productIds.length === 0 || (loadState === "ready" && completedIdsKey === idsKey));

    return (
        <section className={styles.favorites} aria-labelledby="favorites-title">
            <div className={styles.favorites__container}>
                <Breadcrumbs className={styles.favorites__breadcrumbs} items={breadcrumbs} />
                <h1 className={styles.favorites__title} id="favorites-title">
                    {title}
                </h1>

                {isHydrating && (
                    <p className={styles.favorites__message} role="status">
                        Восстанавливаем избранное…
                    </p>
                )}

                {!isHydrating && isLoadError && (
                    <div className={styles.favorites__empty} role="status">
                        <h2 className={styles["favorites__empty-title"]}>
                            Не удалось загрузить избранное
                        </h2>
                        <p className={styles.favorites__message}>
                            Попробуйте ещё раз или перейдите в каталог.
                        </p>
                        <button
                            className={styles.favorites__retry}
                            type="button"
                            onClick={() => {
                                setLoadState("loading");
                                setCompletedIdsKey(null);
                                setRequestNumber((number) => number + 1);
                            }}
                        >
                            Повторить загрузку
                        </button>
                        <Link
                            className={styles["favorites__catalog-link"]}
                            href="/catalog/mattresses"
                        >
                            Перейти в каталог
                        </Link>
                    </div>
                )}

                {!isHydrating && isEmpty && (
                    <div className={styles.favorites__empty} role="status">
                        <h2 className={styles["favorites__empty-title"]}>
                            В избранном пока нет товаров
                        </h2>
                        <p className={styles.favorites__message}>
                            Добавляйте понравившиеся товары, чтобы вернуться к ним позже.
                        </p>
                        <Link
                            className={styles["favorites__catalog-link"]}
                            href="/catalog/mattresses"
                        >
                            Перейти в каталог
                        </Link>
                    </div>
                )}

                {visibleProducts.length > 0 && (
                    <ul className={styles.favorites__grid} aria-label="Товары в избранном">
                        {visibleProducts.map((product, index) => (
                            <li className={styles.favorites__item} key={product.id}>
                                <ProductCard
                                    product={product}
                                    size={isCompact ? "small" : "normal"}
                                    headingLevel={2}
                                    priority={index === 0}
                                    isFavorite
                                    onFavoriteToggle={removeFavorite}
                                    onAddToCart={(productId, size) =>
                                        handleAddToCart(product, size)
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
