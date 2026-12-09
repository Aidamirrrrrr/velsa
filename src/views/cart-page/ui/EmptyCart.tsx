import NextLink from "next/link";

import styles from "./CartPage.module.css";

/** Пустое состояние корзины. */
export function EmptyCart() {
    return (
        <section className={styles["cart__empty"]} aria-labelledby="cart-empty-title">
            <h2 className={styles["cart__empty-title"]} id="cart-empty-title">
                Ваша корзина пуста
            </h2>
            <p className={styles["cart__empty-text"]}>
                Добавьте матрас или другой товар из каталога, чтобы оформить заказ.
            </p>
            <NextLink href="/catalog/mattresses" className={styles["cart__primary-link"]}>
                Перейти в каталог
            </NextLink>
        </section>
    );
}
