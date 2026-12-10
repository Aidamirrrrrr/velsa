"use client";

import "./globals.css";

import styles from "./error-pages.module.css";

type GlobalErrorProps = {
    error: Error & { digest?: string };
    retry: () => void;
};

export default function GlobalError({ retry }: GlobalErrorProps) {
    return (
        <html lang="ru">
            <head>
                <meta name="robots" content="noindex, nofollow" />
                <title>Ошибка — Velsa</title>
            </head>
            <body>
                <main>
                    <section className={styles["error-page"]} aria-labelledby="global-error-title">
                        <p className={styles["error-page__eyebrow"]}>500</p>
                        <h1 className={styles["error-page__title"]} id="global-error-title">
                            Не удалось загрузить страницу
                        </h1>
                        <p className={styles["error-page__text"]}>
                            Произошла ошибка. Попробуйте загрузить страницу ещё раз.
                        </p>
                        <button
                            className={styles["error-page__button"]}
                            onClick={retry}
                            type="button"
                        >
                            Повторить загрузку
                        </button>
                    </section>
                </main>
            </body>
        </html>
    );
}
