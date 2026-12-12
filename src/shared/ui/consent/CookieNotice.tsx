"use client";
import NextLink from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Button } from "../button";
import styles from "./CookieNotice.module.css";
const key = "velsa-cookie-notice";
function subscribe(notify: () => void) {
    window.addEventListener("storage", notify);
    return () => window.removeEventListener("storage", notify);
}
function lastRead() {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** Только информационное уведомление. Закрытие не включает аналитику или рекламу. */
export function CookieNotice({ version }: { version: string }) {
    const seen = useSyncExternalStore(subscribe, lastRead, () => version);
    const [closed, setClosed] = useState<string | null>(null);
    if (seen === version || closed === version) return null;
    return (
        <aside className={styles.notice} aria-label="Использование cookie">
            <p>
                Технические cookie нужны для входа в аккаунт. Корзина, избранное и список сравнения
                сохраняются в браузере. <NextLink href="/legal#cookies">Подробнее</NextLink>
            </p>
            <Button
                size="small"
                variant="secondary"
                onClick={() => {
                    try {
                        localStorage.setItem(key, version);
                    } catch {
                        /* Можно закрыть и при отключённом хранилище. */
                    }
                    setClosed(version);
                }}
            >
                Понятно
            </Button>
        </aside>
    );
}
