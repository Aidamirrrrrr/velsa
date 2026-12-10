"use client";

import NextLink from "next/link";
import { useActionState, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import { useCartStore } from "@/entities/cart";
import { formatPrice } from "@/shared/lib/format";
import { Button, Checkbox, TextArea, TextField } from "@/shared/ui";

import { createOrder } from "../api/actions";
import { initialCheckoutState } from "../model/state";
import { MAX_COMMENT_LENGTH } from "../model/validation";
import styles from "./checkoutForm.module.css";

type CheckoutFormProps = {
    /** Дополнительный блок под итогом, например порядок покупки. */
    aside?: ReactNode;
};

const subscribe = () => () => {};

function createAttemptKey(): string {
    return crypto.randomUUID();
}

/**
 * Форма оформления заказа: контакты, состав корзины и итог.
 * Цены и названия на сервер не отправляются — только товары, размеры и количество.
 * Ключ попытки защищает от двойной отправки: повтор вернёт тот же заказ.
 */
export function CheckoutForm({ aside }: CheckoutFormProps) {
    const items = useCartStore((state) => state.items);
    const clearCart = useCartStore((state) => state.clear);
    const mounted = useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
    const [attemptKey] = useState(createAttemptKey);
    const [state, formAction, isPending] = useActionState(createOrder, initialCheckoutState);

    useEffect(() => {
        if (state.status === "success") {
            clearCart();
        }
    }, [state.status, clearCart]);

    if (state.status === "success") {
        return (
            <section className={styles["checkout__result"]} aria-live="polite">
                <h2 className={styles["checkout__card-title"]}>Заказ № {state.orderId} оформлен</h2>
                <p className={styles["checkout__text"]}>
                    Менеджер свяжется с вами с 8:00 до 18:00 МСК, проверит заказ и согласует
                    доставку и оплату.
                </p>
                <NextLink href="/catalog/mattresses" className={styles["checkout__link"]}>
                    Вернуться в каталог
                </NextLink>
            </section>
        );
    }

    if (!mounted) {
        return <p className={styles["checkout__text"]}>Загружаем корзину…</p>;
    }

    if (items.length === 0) {
        return (
            <section className={styles["checkout__result"]}>
                <h2 className={styles["checkout__card-title"]}>В корзине пока нет товаров</h2>
                <p className={styles["checkout__text"]}>
                    Добавьте товары в корзину, чтобы оформить заказ.
                </p>
                <NextLink href="/catalog/mattresses" className={styles["checkout__link"]}>
                    Перейти в каталог
                </NextLink>
            </section>
        );
    }

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const payload = JSON.stringify(
        items.map((item) => ({
            productId: item.productId,
            size: item.size,
            quantity: item.quantity,
        })),
    );

    return (
        <form action={formAction} className={styles.checkout} noValidate>
            <input type="hidden" name="idempotencyKey" value={attemptKey} />
            <input type="hidden" name="items" value={payload} />

            <section className={styles["checkout__card"]} aria-labelledby="checkout-contacts">
                <div className={styles["checkout__intro"]}>
                    <h2 className={styles["checkout__card-title"]} id="checkout-contacts">
                        Заполните ваши контактные данные
                    </h2>
                    <p className={styles["checkout__text"]}>
                        После отправки запроса наши менеджеры свяжутся с вами для уточнения условий
                        и деталей заказа (с 8:00 до 18:00 МСК), проверят заказ и согласуют доставку.
                    </p>
                </div>
                <div className={styles["checkout__fields"]}>
                    <div className={styles["checkout__row"]}>
                        <TextField
                            name="name"
                            label="Имя*"
                            placeholder="Введите ваше имя"
                            autoComplete="name"
                            required
                            defaultValue={state.values?.name}
                            error={state.errors?.name}
                        />
                        <TextField
                            name="phone"
                            type="tel"
                            label="Телефон*"
                            placeholder="Введите ваш телефон"
                            autoComplete="tel"
                            inputMode="tel"
                            required
                            defaultValue={state.values?.phone}
                            error={state.errors?.phone}
                        />
                    </div>
                    <TextArea
                        name="comment"
                        label="Комментарий к заказу"
                        rows={8}
                        maxLength={MAX_COMMENT_LENGTH}
                        defaultValue={state.values?.comment}
                        error={state.errors?.comment}
                    />
                    <div className={styles["checkout__consent"]}>
                        <Checkbox
                            name="consent"
                            label="Согласен на обработку персональных данных"
                            defaultChecked={state.values?.consent}
                            error={state.errors?.consent}
                        />
                        <p className={styles["checkout__note"]}>
                            Нажимая на кнопку «Оформить заказ», я соглашаюсь с{" "}
                            <NextLink href="/privacy">
                                Политикой конфиденциальности и обработки персональных данных
                            </NextLink>
                        </p>
                    </div>
                </div>
            </section>

            <div className={styles["checkout__aside"]}>
                <section className={styles["checkout__summary"]} aria-labelledby="checkout-total">
                    <div className={styles["checkout__summary-rows"]}>
                        <p className={styles["checkout__total"]}>
                            <span id="checkout-total">Итого</span>
                            <span className={styles["checkout__leader"]} aria-hidden="true" />
                            <span>{formatPrice(total)}</span>
                        </p>
                        <p className={styles["checkout__count"]}>
                            <span>Товаров, {count} шт.</span>
                            <span className={styles["checkout__leader"]} aria-hidden="true" />
                            <span>{formatPrice(total)}</span>
                        </p>
                        <ul className={styles["checkout__items"]} aria-label="Состав заказа">
                            {items.map((item) => (
                                <li
                                    key={`${item.productId}::${item.size ?? ""}`}
                                    className={styles["checkout__item"]}
                                >
                                    <span className={styles["checkout__item-row"]}>
                                        <span>
                                            {item.name}
                                            {item.size ? `, ${item.size}` : ""}
                                            {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                                        </span>
                                        <span>{formatPrice(item.price * item.quantity)}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    {state.message && (
                        <p className={styles["checkout__error"]} role="alert">
                            {state.message}
                        </p>
                    )}
                    <Button
                        type="submit"
                        className={styles["checkout__submit"]}
                        disabled={isPending}
                    >
                        {isPending ? "Оформляем…" : "Оформить заказ"}
                    </Button>
                </section>
                {aside}
            </div>
        </form>
    );
}
