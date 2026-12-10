import type { Metadata } from "next";
import Link from "next/link";

import styles from "./error-pages.module.css";

export const metadata: Metadata = {
    title: "Страница не найдена",
    description: "Запрашиваемая страница не найдена. Перейдите на главную или в каталог Velsa.",
};

export default function NotFound() {
    return (
        <section className={styles["error-page"]} aria-labelledby="not-found-title">
            <p className={styles["error-page__eyebrow"]}>404</p>
            <h1 className={styles["error-page__title"]} id="not-found-title">
                Страница не найдена
            </h1>
            <p className={styles["error-page__text"]}>
                Возможно, адрес изменился или страница больше не существует.
            </p>
            <nav aria-label="Восстановление навигации" className={styles["error-page__actions"]}>
                <Link className={styles["error-page__link"]} href="/">
                    На главную
                </Link>
                <Link className={styles["error-page__link"]} href="/catalog/mattresses">
                    Каталог матрасов
                </Link>
            </nav>
        </section>
    );
}
