"use client";

import styles from "./error-pages.module.css";

type ErrorFallbackProps = {
    retry: () => void;
};

export function ErrorFallback({ retry }: ErrorFallbackProps) {
    return (
        <section className={styles["error-page"]} aria-labelledby="error-title">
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
