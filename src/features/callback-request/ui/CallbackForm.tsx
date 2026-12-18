"use client";
import { ConsentField, usePolicyVersion } from "@/shared/ui/consent/ConsentField";

import { useActionState, type ReactNode } from "react";

import { Button, TextField, TextArea, PhoneField } from "@/shared/ui";

import { requestCallback } from "../api/actions";
import type { CallbackSource } from "../model/sources";
import { initialCallbackState } from "../model/state";
import styles from "./CallbackForm.module.css";

type CallbackFormProps = {
    /** Источник заявки, который сохраняет server action. */
    source?: CallbackSource;
    /** Показывать необязательное поле «Город»: на главной и в корпоративной форме. */
    withCity?: boolean;
    /** Показывать обязательные корпоративные поля на B2B-страницах. */
    withBusinessContacts?: boolean;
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
    withCity = false,
    withBusinessContacts = false,
    secondaryAction,
}: CallbackFormProps = {}) {
    const policyVersion = usePolicyVersion();
    const [state, formAction, isPending] = useActionState(requestCallback, initialCallbackState);

    if (state.status === "success") {
        return (
            <div className={styles["callback-form__success"]} role="status">
                <p>{state.message}</p>
            </div>
        );
    }

    return (
        <form
            action={formAction}
            aria-busy={isPending}
            className={[
                styles["callback-form"],
                withBusinessContacts && styles["callback-form--business"],
            ]
                .filter(Boolean)
                .join(" ")}
            noValidate
        >
            <input type="hidden" name="source" value={source} />
            <div className={styles["callback-form__contacts"]}>
                <TextField
                    name="name"
                    label="Ваше имя"
                    placeholder={withBusinessContacts ? "Введите ваше имя" : undefined}
                    autoComplete="name"
                    defaultValue={state.values?.name}
                    error={state.errors?.name}
                />
                {withBusinessContacts && (
                    <>
                        <TextField
                            name="company"
                            label="Компания"
                            placeholder="Введите название компании"
                            autoComplete="organization"
                            required
                            defaultValue={state.values?.company}
                            error={state.errors?.company}
                        />
                        <TextField
                            name="email"
                            type="email"
                            label="Email"
                            placeholder="Введите email"
                            autoComplete="email"
                            required
                            defaultValue={state.values?.email}
                            error={state.errors?.email}
                        />
                    </>
                )}
                {withCity && (
                    <TextField
                        name="city"
                        label="Город"
                        placeholder={withBusinessContacts ? "Введите ваш город" : undefined}
                        autoComplete="address-level2"
                        defaultValue={state.values?.city}
                        error={state.errors?.city}
                    />
                )}
                <PhoneField
                    name="phone"
                    label="Телефон"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="+7 (___) ___-__-__"
                    defaultValue={state.values?.phone}
                    error={state.errors?.phone}
                />
            </div>
            <div className={styles["callback-form__response"]}>
                {withBusinessContacts && (
                    <TextArea
                        label="Текст запроса"
                        name="message"
                        placeholder="Введите текст запроса"
                        rows={6}
                        maxLength={100}
                        description="До 100 символов"
                        defaultValue={state.values?.message}
                        error={state.errors?.message}
                    />
                )}
                <ConsentField checked={state.values?.consent} error={state.errors?.consent} />
                {state.message && (
                    <p className={styles["callback-form__message"]} role="alert">
                        {state.message}
                    </p>
                )}
                <div className={styles["callback-form__actions"]}>
                    {secondaryAction}
                    <Button
                        type="submit"
                        size={withBusinessContacts ? "normal" : "large"}
                        disabled={isPending || !policyVersion}
                    >
                        {isPending
                            ? "Отправляем"
                            : withBusinessContacts
                              ? "Отправить запрос"
                              : "Отправить"}
                    </Button>
                </div>
            </div>
        </form>
    );
}
