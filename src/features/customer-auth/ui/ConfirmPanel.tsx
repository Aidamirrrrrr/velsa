"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Icon, Link } from "@/shared/ui";
import { confirmLogin } from "../api/actions";
import styles from "./Auth.module.css";

const subscribe = () => () => {};

export function ConfirmPanel() {
    const formRef = useRef<HTMLFormElement>(null);
    // В CSR фрагмент читаем при инициализации формы, а в SSR кнопка всегда выключена.
    const [token] = useState(() =>
        typeof window === "undefined" ? "" : window.location.hash.slice(1),
    );
    const ready = useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
    useEffect(() => {
        // Фрагмент не уходит на сервер с GET. После открытия не оставляем его в адресной строке.
        const hash = window.location.hash;
        if (hash) {
            window.history.replaceState(window.history.state, "", window.location.pathname);
        }
    }, []);
    const [state, confirm, pending] = useActionState(async () => {
        const form = new FormData();
        form.set("token", token);
        return confirmLogin(form);
    }, "idle");
    const invalid = state === "invalid";
    useEffect(() => {
        if (invalid) formRef.current?.querySelector("a")?.focus();
    }, [invalid]);
    return (
        <form ref={formRef} className={styles.auth__form} action={confirm} aria-busy={pending}>
            <Icon name="action-locked" size={32} className={styles.auth__icon} />
            <div className={styles.auth__heading}>
                <h1 className={styles.auth__title}>
                    {invalid ? "Ссылка недоступна" : "Подтвердите вход"}
                </h1>
                {invalid ? (
                    <p role="alert" className={styles.auth__description}>
                        Ссылка уже использована, истекла или открыта в другом браузере. Запросите
                        новую ссылку и откройте её в этом же браузере.
                    </p>
                ) : (
                    <p className={styles.auth__description}>
                        Если вы запросили письмо в этом браузере, подтвердите вход в личный кабинет
                        Velsa.
                    </p>
                )}
            </div>
            {state === "unavailable" && (
                <p className={styles.auth__error} role="alert">
                    Не удалось войти. Попробуйте ещё раз.
                </p>
            )}
            {pending && (
                <span role="status" className="u-visually-hidden">
                    Проверяем ссылку
                </span>
            )}
            {!invalid && (
                <Button size="large" type="submit" disabled={!ready || pending}>
                    {pending ? "Проверяем…" : "Подтвердить вход"}
                </Button>
            )}
            {!ready && (
                <p className={styles.auth__noScript}>
                    Для подтверждения включите JavaScript и откройте письмо заново.
                </p>
            )}
            <Link href="/login">Запросить новую ссылку здесь</Link>
        </form>
    );
}
