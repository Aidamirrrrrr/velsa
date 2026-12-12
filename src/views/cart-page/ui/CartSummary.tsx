import NextLink from "next/link";

import { formatPrice } from "@/shared/lib/format";

import styles from "./CartPage.module.css";

type CartSummaryProps = {
    href: string;
    total: number;
    count: number;
    hasSelected: boolean;
};

/** Итог корзины и переход к оформлению. */
export function CartSummary({ href, total, count, hasSelected }: CartSummaryProps) {
    return (
        <aside className={styles["cart__summary"]} aria-labelledby="cart-summary-title">
            <div className={styles["cart__summary-total"]}>
                <h2 className={styles["cart__summary-title"]} id="cart-summary-title">
                    Итого
                </h2>
                <p className={styles["cart__summary-total-value"]} aria-live="polite">
                    {formatPrice(total)}
                </p>
            </div>

            <p className={styles["cart__summary-row"]}>
                <span>Товаров, {count} шт.</span>
                <span>{formatPrice(total)}</span>
            </p>

            {hasSelected ? (
                <NextLink href={href} className={styles["cart__checkout"]}>
                    Перейти к оформлению
                </NextLink>
            ) : (
                <button type="button" className={styles["cart__checkout"]} disabled>
                    Перейти к оформлению
                </button>
            )}

            {!hasSelected && (
                <p className={styles["cart__summary-hint"]}>
                    Выберите хотя бы один товар, чтобы перейти к оформлению.
                </p>
            )}
        </aside>
    );
}
