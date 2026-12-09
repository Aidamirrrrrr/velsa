import { deliveryInfo } from "../config/delivery";
import styles from "./ProductPage.module.css";

type ProductDetailsProps = {
    characteristics: { label: string; value: string }[];
    description?: string;
};

/**
 * Раскрывающиеся разделы товара.
 * `<details>` работает без JavaScript и остаётся доступным с клавиатуры.
 */
export function ProductDetails({ characteristics, description }: ProductDetailsProps) {
    return (
        <div className={styles["details"]}>
            {characteristics.length > 0 && (
                <details className={styles["details__item"]} open>
                    <summary className={styles["details__summary"]}>Характеристики</summary>
                    <dl className={styles["details__list"]}>
                        {characteristics.map((item) => (
                            <div className={styles["details__row"]} key={item.label}>
                                <dt className={styles["details__term"]}>{item.label}</dt>
                                <dd className={styles["details__value"]}>{item.value}</dd>
                            </div>
                        ))}
                    </dl>
                </details>
            )}

            {description && (
                <details className={styles["details__item"]}>
                    <summary className={styles["details__summary"]}>Описание</summary>
                    <p className={styles["details__text"]}>{description}</p>
                </details>
            )}

            <details className={styles["details__item"]}>
                <summary className={styles["details__summary"]}>{deliveryInfo.title}</summary>
                {deliveryInfo.paragraphs.map((paragraph) => (
                    <p className={styles["details__text"]} key={paragraph}>
                        {paragraph}
                    </p>
                ))}
            </details>
        </div>
    );
}
