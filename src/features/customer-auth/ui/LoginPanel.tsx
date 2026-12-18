"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Icon, Link, TextField } from "@/shared/ui";
import { ConsentField, usePolicyVersion } from "@/shared/ui/consent/ConsentField";
import { requestLogin, type MailState } from "../api/actions";
import styles from "./Auth.module.css";

type LoginProps = { mode: "local" | "yandex" | "offline" };

export function LoginPanel({ mode }: LoginProps) {
    const policyVersion = usePolicyVersion();
    const formRef = useRef<HTMLFormElement>(null);
    const [email, setEmail] = useState("");
    const [remaining, setRemaining] = useState(0);
    const [editing, setEditing] = useState(true);
    const [state, submit, pending] = useActionState(async (previous: MailState, form: FormData) => {
        const result = await requestLogin(previous, form);
        if (result === "sent") {
            setRemaining(60);
        }
        setEditing(false);
        return result;
    }, "idle");
    const sent = !editing && state === "sent";
    useEffect(() => {
        if (pending || state === "idle") return;
        if (sent) formRef.current?.querySelector("h1")?.focus();
        else formRef.current?.querySelector("input")?.focus();
    }, [pending, sent, state]);
    useEffect(() => {
        if (remaining <= 0) return;
        const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
        return () => clearTimeout(timer);
    }, [remaining]);

    if (mode === "offline" || (mode === "yandex" && !policyVersion))
        return (
            <>
                <Icon name="action-locked" size={32} className={styles.auth__icon} />
                <h1 className={styles.auth__title}>Вход временно недоступен</h1>
                <p className={styles.auth__description}>
                    Сейчас мы не можем отправить письмо. Попробуйте позже.
                </p>
                <Link href="/">Вернуться на главную</Link>
            </>
        );

    return (
        <form
            ref={formRef}
            className={styles.auth__form}
            action={submit}
            aria-busy={pending}
            noValidate
        >
            <Icon
                name={sent ? "other-mail" : "action-person-user-outline"}
                size={32}
                className={styles.auth__icon}
            />
            {sent ? (
                <div role="status" className={styles.auth__heading}>
                    <h1 tabIndex={-1} className={styles.auth__title}>
                        Проверьте почту
                    </h1>
                    <p className={styles.auth__description}>
                        Адрес для входа: <strong>{email.trim()}</strong>. Откройте ссылку из письма
                        в этом же браузере и подтвердите вход. Ссылка действует 10 минут.
                    </p>
                    {mode === "local" && (
                        <p className={styles.auth__hint}>
                            Локальный режим: письмо доступно только в тестовом ящике, на почту оно
                            не отправляется.
                        </p>
                    )}
                </div>
            ) : (
                <div className={styles.auth__heading}>
                    <h1 className={styles.auth__title}>Вход в кабинет</h1>
                    <p className={styles.auth__description}>
                        Пришлём на почту ссылку для входа без пароля. Если вы у нас впервые,
                        создадим кабинет после подтверждения.
                    </p>
                </div>
            )}
            {sent ? (
                <input type="hidden" name="email" value={email} />
            ) : (
                <div aria-live="polite">
                    <TextField
                        name="email"
                        label="Электронная почта"
                        type="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        inputMode="email"
                        required
                        maxLength={254}
                        placeholder="name@example.ru"
                        leadingIcon={<Icon name="other-mail" />}
                        value={email}
                        onChange={(event) => {
                            setEditing(true);
                            setEmail(event.target.value);
                        }}
                        readOnly={pending}
                        error={
                            !editing && state === "invalid"
                                ? "Введите корректный адрес электронной почты"
                                : undefined
                        }
                    />
                </div>
            )}
            {mode === "yandex" && (
                <ConsentField
                    error={
                        !editing && state === "consent"
                            ? "Подтвердите актуальную политику обработки данных."
                            : undefined
                    }
                />
            )}
            {!editing && state === "unavailable" && (
                <p role="alert" className={styles.auth__error}>
                    Не удалось отправить письмо. Попробуйте позже.
                </p>
            )}
            {pending && (
                <span role="status" className="u-visually-hidden">
                    Запрашиваем письмо для входа
                </span>
            )}
            <Button size="large" type="submit" disabled={pending || (sent && remaining > 0)}>
                {pending
                    ? "Отправляем…"
                    : !sent
                      ? "Получить ссылку"
                      : remaining > 0
                        ? "Повторить через " + remaining + " с"
                        : "Отправить ещё раз"}
            </Button>
            {sent ? (
                <Button variant="tertiary" disabled={pending} onClick={() => setEditing(true)}>
                    Изменить почту
                </Button>
            ) : (
                <p className={styles.auth__hint}>
                    Откройте письмо в том же браузере, в котором запрашиваете ссылку.
                </p>
            )}
        </form>
    );
}
