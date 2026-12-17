"use client";
import { useHydrated } from "@/shared/lib/useHydrated";
import { ConsentField, usePolicyVersion } from "@/shared/ui/consent/ConsentField";

import NextLink from "next/link";
import {
    useActionState,
    useEffect,
    useState,
    useRef,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import { useCartStore, checkoutSelection, remainingCart, type CartItem } from "@/entities/cart";
import { formatPrice } from "@/shared/lib/format";
import type { CheckoutOptions } from "../model/options";
import { Button, Select, TextArea, TextField, PhoneField, Checkbox } from "@/shared/ui";

import { createOrder } from "../api/actions";
import { initialCheckoutState } from "../model/state";
import { MAX_COMMENT_LENGTH } from "../model/validation";
import styles from "./checkoutForm.module.css";

type CheckoutFormProps = {
    /** Дополнительный блок под итогом, например порядок покупки. */
    aside?: ReactNode;
    options?: CheckoutOptions;
};

function createAttemptKey(): string {
    return crypto.randomUUID();
}

/**
 * Форма оформления заказа: контакты, состав корзины и итог.
 * Итог из браузера нужен только для обнаружения смены цены. Сумму считает сервер.
 * Ключ попытки защищает от двойной отправки: повтор вернёт тот же заказ.
 */
export function CheckoutForm({ aside, options }: CheckoutFormProps) {
    const mounted = useHydrated();
    if (!mounted)
        return (
            <p className={styles.checkout__text} role="status">
                Загружаем корзину…
            </p>
        );
    return <ReadyCheckout key={options?.sessionTag} aside={aside} options={options} />;
}

function onSelectionChange(notify: () => void) {
    window.addEventListener("hashchange", notify);
    return () => window.removeEventListener("hashchange", notify);
}

// Этот компонент создаётся только после гидратации, поэтому ключ не генерируется при SSR.
function ReadyCheckout({ aside, options }: CheckoutFormProps) {
    const fragment = useSyncExternalStore(onSelectionChange, () => window.location.hash);
    const cart = useCartStore((state) => state.items);
    const selected = checkoutSelection(cart, fragment);
    const submitted = useRef<CartItem[] | null>(null);
    const [attemptKey] = useState(createAttemptKey);
    const policyVersion = usePolicyVersion();
    const [state, formAction, isPending] = useActionState(createOrder, initialCheckoutState);

    useEffect(() => {
        if (state.status === "success" && submitted.current) {
            const ordered = submitted.current;
            submitted.current = null;
            useCartStore.setState(({ items }) => ({ items: remainingCart(items, ordered) }));
        }
    }, [state.status]);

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

    if (!selected)
        return (
            <section className={styles.checkout__result}>
                <h2 className={styles["checkout__card-title"]}>Состав корзины изменился</h2>
                <p>Проверьте товары и заново выберите позиции для заказа.</p>
                <NextLink className={styles.checkout__link} href="/cart">
                    Проверить корзину
                </NextLink>
            </section>
        );
    const items = selected;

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
        <form
            onSubmit={() => {
                submitted.current = items;
            }}
            // React вызывает reset и после ошибки валидации. При успехе форма размонтируется.
            onReset={(event) => event.preventDefault()}
            action={formAction}
            className={styles.checkout}
            noValidate
        >
            <input type="hidden" name="idempotencyKey" value={attemptKey} />
            <input type="hidden" name="items" value={payload} />
            <input type="hidden" name="expectedTotal" value={total} />
            <input type="hidden" name="sessionTag" value={options?.sessionTag ?? ""} />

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
                        <PhoneField
                            name="phone"
                            label="Телефон*"
                            placeholder="Введите ваш телефон"
                            autoComplete="tel"
                            inputMode="tel"
                            required
                            defaultValue={state.values?.phone}
                            error={state.errors?.phone}
                        />
                    </div>
                    {options && options.addresses.length > 0 && (
                        <Select
                            label="Адрес из личного кабинета"
                            name="addressId"
                            placeholder="Уточню при звонке"
                            options={options.addresses.map(({ id, address }) => ({
                                value: id,
                                label: address,
                            }))}
                        />
                    )}
                    {options && options.delivery.length > 0 && (
                        <Select
                            label="Предпочтительный способ доставки"
                            name="delivery"
                            placeholder="Обсудить с консультантом"
                            options={options.delivery.map((label) => ({ label, value: label }))}
                            description="Стоимость доставки в сумму товаров не входит."
                        />
                    )}
                    {options && options.payment.length > 0 && (
                        <Select
                            label="Предпочтительный способ оплаты"
                            name="payment"
                            placeholder="Обсудить с консультантом"
                            options={options.payment.map((label) => ({ label, value: label }))}
                            description="Оплата на сайте не списывается."
                        />
                    )}
                    <div className={styles["checkout__comment"]}>
                        <TextArea
                            name="comment"
                            label="Комментарий к заказу"
                            rows={8}
                            maxLength={MAX_COMMENT_LENGTH}
                            defaultValue={state.values?.comment}
                            error={state.errors?.comment}
                        />
                    </div>
                    <div className={styles["checkout__consent"]}>
                        <ConsentField error={state.errors?.consent} />
                        <input
                            type="hidden"
                            name="offerVersion"
                            value={options?.offerVersion ?? ""}
                        />
                        <Checkbox
                            key={options?.offerVersion}
                            name="offerConsent"
                            label="Принимаю условия публичной оферты"
                            disabled={!options?.offerVersion}
                            error={state.errors?.offerConsent}
                        />
                        <p className={styles.checkout__text}>
                            {!options?.offerVersion && "Оформление временно недоступно. "}
                            <NextLink
                                className={styles.checkout__link}
                                href="/offer"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Публичная оферта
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
                        disabled={
                            isPending || !policyVersion || !options?.offerVersion || !attemptKey
                        }
                    >
                        {isPending ? "Оформляем…" : "Оформить заказ"}
                    </Button>
                </section>
                {aside}
            </div>
        </form>
    );
}
