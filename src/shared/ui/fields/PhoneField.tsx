"use client";

import type { ComponentProps } from "react";
import { normalizePhone, validatePhone } from "@/shared/lib/contact";
import { TextField } from "./Fields";

/** Форматируем только полный номер при уходе из поля: вставка и позиция курсора не ломаются. */
export function PhoneField({
    onBlur,
    ...props
}: Omit<ComponentProps<typeof TextField>, "type" | "value">) {
    return (
        <TextField
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={32}
            placeholder="+7 (___) ___-__-__"
            {...props}
            onBlur={(event) => {
                const raw = event.currentTarget.value;
                if (!validatePhone(raw) && /^[+\d\s()-]+$/.test(raw)) {
                    const digits = normalizePhone(raw);
                    event.currentTarget.value = digits.replace(
                        /^7(\d{3})(\d{3})(\d{2})(\d{2})$/,
                        "+7 ($1) $2-$3-$4",
                    );
                }
                onBlur?.(event);
            }}
        />
    );
}
