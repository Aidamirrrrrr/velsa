"use client";

import NextLink from "next/link";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { checkoutHref, useCartStore, type CartItem } from "@/entities/cart";
import type { ProductCardProduct } from "@/entities/product";
import { Icon } from "@/shared/ui";
import { ProductCarousel } from "@/widgets/product-carousel";

import { countCartItems, getCartItemKey, sumCartItems } from "../lib/cartTotals";
import { CartItemRow } from "./CartItemRow";
import { CartSummary } from "./CartSummary";
import { EmptyCart } from "./EmptyCart";
import styles from "./CartPage.module.css";

type CartPageProps = {
    recommended: ProductCardProduct[];
    saved?:ReactNode;
};

const subscribe = () => () => {};

/** Страница корзины: товары из localStorage, выбор, итог и рекомендации. */
export function CartPage({ recommended, saved }: CartPageProps) {
    const items = useCartStore((state) => state.items);
    const addItem = useCartStore((state) => state.addItem);
    const removeItem = useCartStore((state) => state.removeItem);
    const setQuantity = useCartStore((state) => state.setQuantity);
    const mounted = useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
    const [deselected, setDeselected] = useState<ReadonlySet<string>>(() => new Set());
    const selectAllRef = useRef<HTMLInputElement>(null);

    const selectedItems = items.filter((item) => !deselected.has(getCartItemKey(item)));
    const allSelected = items.length > 0 && selectedItems.length === items.length;
    const someSelected = selectedItems.length > 0 && !allSelected;
    const total = sumCartItems(selectedItems);
    const count = countCartItems(selectedItems);
    const hasSelected = selectedItems.length > 0;

    useEffect(() => {
        if (selectAllRef.current) {
            selectAllRef.current.indeterminate = someSelected;
        }
    }, [someSelected]);

    const recommendedById = new Map(recommended.map((product) => [product.id, product]));

    function toggleItem(item: CartItem) {
        const key = getCartItemKey(item);
        setDeselected((current) => {
            const next = new Set(current);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            return next;
        });
    }

    function toggleAll() {
        setDeselected(allSelected ? new Set(items.map(getCartItemKey)) : new Set());
    }

    function removeSingle(item: CartItem) {
        removeItem(item.productId, item.size ?? null);
        setDeselected((current) => {
            const next = new Set(current);
            next.delete(getCartItemKey(item));
            return next;
        });
    }

    function removeSelected() {
        for (const item of selectedItems) {
            removeItem(item.productId, item.size ?? null);
        }
        setDeselected((current) => {
            const next = new Set(current);
            for (const item of selectedItems) {
                next.delete(getCartItemKey(item));
            }
            return next;
        });
    }

    function addRecommended(productId: string, size: string) {
        const product = recommendedById.get(productId);
        if (!product) {
            return;
        }
        const variant = product.sizes.find((option) => option.value === size);
        if (!variant) {
            return;
        }
        addItem({
            productId: product.id,
            slug: product.href.replace("/product/", ""),
            name: product.name,
            price: variant.price,
            size: variant.value,
            imageUrl: product.image.src,
            imageAlt: product.image.alt,
        });
    }

    return (
        <div className={styles["cart"]}>
            <div className={styles["cart__container"]}>
                <NextLink href="/catalog/mattresses" className={styles["cart__back"]}>
                    <Icon name="arrow-chevron-left" size={16} />
                    Вернуться к покупкам
                </NextLink>

                <h1 className={styles["cart__title"]}>Корзина</h1>

                {!mounted ? (
                    <div className={styles["cart__loading"]} role="status">
                        Загружаем корзину…
                        <noscript>
                            <p>Для работы корзины включите JavaScript в браузере.</p>
                        </noscript>
                    </div>
                ) : items.length === 0 ? (
                    <div className={styles.cart__rail}><EmptyCart />{saved}</div>
                ) : (
                    <div className={styles["cart__layout"]}>
                        <div className={styles["cart__main"]}>
                            <div className={styles["cart__toolbar"]}>
                                <label
                                    className={["ui-control", styles["cart__select-all"]].join(" ")}
                                >
                                    <input
                                        ref={selectAllRef}
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={toggleAll}
                                    />
                                    <span>Выбрать всё</span>
                                </label>

                                <button
                                    type="button"
                                    className={styles["cart__remove-selected"]}
                                    onClick={removeSelected}
                                    disabled={!hasSelected}
                                >
                                    Удалить выбранные
                                </button>
                            </div>

                            <ul className={styles["cart__list"]}>
                                {items.map((item, index) => {
                                    const key = getCartItemKey(item);
                                    return (
                                        <CartItemRow
                                            key={key}
                                            item={item}
                                            selected={!deselected.has(key)}
                                            priority={index === 0}
                                            onSelectChange={() => toggleItem(item)}
                                            onQuantityChange={(quantity) =>
                                                setQuantity(item.productId, quantity, item.size)
                                            }
                                            onRemove={() => removeSingle(item)}
                                        />
                                    );
                                })}
                            </ul>
                        </div>

                        <div className={styles.cart__rail}><CartSummary href={checkoutHref(items,selectedItems)} total={total} count={count} hasSelected={hasSelected} />{saved}</div>
                    </div>
                )}

                <ProductCarousel
                    title="Рекомендуемые товары"
                    products={recommended}
                    className={styles["cart__recommended"]}
                    onAddToCart={addRecommended}
                />
            </div>
        </div>
    );
}
