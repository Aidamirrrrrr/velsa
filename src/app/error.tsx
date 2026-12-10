"use client";

import styles from "./error-pages.module.css";

type ErrorPageProps = {
    error: Error & { digest?: string };
    retry: () => void;
};

export default function ErrorPage({ retry }: ErrorPageProps) {
    return (
        <section className={styles["error-page"]} aria-labelledby="error-title">
            <meta name="robots" content="noindex, nofollow" />
            <p className={styles["error-page__eyebrow"]}>500</p>
            <h1 className={styles["error-page__title"]} id="error-title">
                Не удалось загрузить страницу
            </h1>
            <p className={styles["error-page__text"]}>
                Произошла ошибка. Попробуйте загрузить страницу ещё раз.
            </p>
            <button className={styles["error-page__button"]} onClick={retry} type="button">
                Повторить загрузку
            </button>
        </section>
    );
}
