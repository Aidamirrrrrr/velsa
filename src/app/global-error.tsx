"use client";

import "./globals.css";

import { ErrorFallback } from "./ErrorFallback";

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
                    <ErrorFallback retry={retry} />
                </main>
            </body>
        </html>
    );
}
