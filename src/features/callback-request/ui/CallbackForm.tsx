"use client";

import { useActionState, type ReactNode } from "react";

import { Button, Checkbox, TextField } from "@/shared/ui";

import { requestCallback } from "../api/actions";
import type { CallbackSource } from "../model/sources";
import { initialCallbackState } from "../model/state";
import styles from "./CallbackForm.module.css";

type CallbackFormProps = {
    /** Источник заявки, который сохраняет server action. */
    source?: CallbackSource;
    /** Вторая кнопка рядом с отправкой, например звонок в магазин. */
    secondaryAction?: ReactNode;
};

/**
 * Форма обратного звонка.
 * Проверка выполняется и в браузере, и в server action; повторная отправка
 * защищена ограничением частоты и ключом дедупликации.
 */
export function CallbackForm({
    source = "catalog-category",
    secondaryAction,
}: CallbackFormProps = {}) {
    const [state, formAction, isPending] = useActionState(requestCallback, initialCallbackState);

    if (state.status === "success") {
        return (
            <div className={styles["callback-form__success"]} role="status">
                <p>{state.message}</p>
            </div>
        );
    }

    return (
        <form action={formAction} className={styles["callback-form"]} noValidate>
            <input type="hidden" name="source" value={source} />
            <TextField
                name="name"
                label="Ваше имя"
                autoComplete="name"
                defaultValue={state.values?.name}
                error={state.errors?.name}
            />
            <TextField
                name="phone"
                type="tel"
                label="Телефон"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+7 (___) ___-__-__"
                defaultValue={state.values?.phone}
                error={state.errors?.phone}
            />
            <Checkbox
                name="consent"
                label="Согласен на обработку персональных данных"
                error={state.errors?.consent}
            />
            {state.message && (
                <p className={styles["callback-form__message"]} role="alert">
                    {state.message}
                </p>
            )}
            <div className={styles["callback-form__actions"]}>
                {secondaryAction}
                <Button type="submit" size="large" disabled={isPending}>
                    {isPending ? "Отправляем" : "Отправить"}
                </Button>
            </div>
        </form>
    );
}
