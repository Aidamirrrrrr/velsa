import { CheckoutForm, type CheckoutOptions } from "@/features/checkout";
import { PURCHASE_STEPS, PURCHASE_STEPS_TITLE } from "@/shared/config";
import { Icon, Link } from "@/shared/ui";

import styles from "./checkoutPage.module.css";

/** Блок «Как совершить покупку» под итогом заказа. */
function PurchaseSteps() {
    return (
        <section className={styles["checkout-page__help"]} aria-labelledby="checkout-help">
            <h2 className={styles["checkout-page__help-title"]} id="checkout-help">
                {PURCHASE_STEPS_TITLE}
            </h2>
            <ol className={styles["checkout-page__help-list"]}>
                {PURCHASE_STEPS.map((step) => (
                    <li key={step}>{step}</li>
                ))}
            </ol>
        </section>
    );
}

/** Страница оформления заказа по макету `1817:38326`. */
export function CheckoutPage({ options }: { options?: CheckoutOptions }) {
    return (
        <div className={styles["checkout-page"]}>
            <div className={styles["checkout-page__container"]}>
                <Link
                    href="/cart"
                    variant="secondary"
                    size="small"
                    iconLeft={<Icon name="arrow-arrows-in-circle-left" size={16} />}
                >
                    Вернуться в корзину
                </Link>
                <h1 className={styles["checkout-page__title"]}>Оформление заказа</h1>
                <CheckoutForm options={options} aside={<PurchaseSteps />} />
            </div>
        </div>
    );
}
