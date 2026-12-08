"use client";

import NextLink from "next/link";
import { useSyncExternalStore } from "react";

import { selectCartCount, useCartStore } from "@/entities/cart";
import { Icon } from "@/shared/ui";

import styles from "./header.module.css";

/** Подписка-заглушка: нужна только чтобы отличить серверный рендер от клиента. */
const subscribe = () => () => {};

/**
 * Ссылка на корзину со счётчиком товаров из клиентского стора.
 * Счётчик появляется после гидратации, поэтому серверная и первая клиентская
 * разметки совпадают.
 */
export function CartLink({ compact = false }: { compact?: boolean }) {
    const count = useCartStore(selectCartCount);
    const mounted = useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );

    const visibleCount = mounted && count > 0 ? count : 0;
    const label = visibleCount > 0 ? `Корзина, товаров: ${visibleCount}` : "Корзина";

    return (
        <NextLink
            href="/cart"
            className={[styles.header__action, compact && styles["header__action--compact"]]
                .filter(Boolean)
                .join(" ")}
            aria-label={label}
        >
            <span className={styles["header__action-icon"]}>
                <Icon name="other-shopping-cart" loading="eager" />
                {visibleCount > 0 && (
                    <span className={styles["header__action-badge"]} aria-hidden="true">
                        {visibleCount > 99 ? "99+" : visibleCount}
                    </span>
                )}
            </span>
            <span className={styles["header__action-label"]} aria-hidden="true">
                Корзина
            </span>
        </NextLink>
    );
}
