import { normalizePhone, validateName, validatePhone } from "@/shared/lib/contact";
import type { CallbackSource } from "./sources";

/** Поля заявки на обратный звонок. */
export type CallbackInput = {
    name: string;
    phone: string;
    /** Город необязателен: форма каталога его не собирает. */
    city?: string;
    company?: string;
    email?: string;
    message?: string;
    source?: CallbackSource;
    consent: boolean;
};

/** Ошибки полей заявки. */
export type CallbackErrors = Partial<
    Record<"name" | "city" | "phone" | "consent" | "company" | "email" | "message", string>
>;

const MIN_CITY_LENGTH = 2;
const MAX_CITY_LENGTH = 60;
const MAX_COMPANY_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;

export { normalizePhone };

/**
 * Проверяет заявку на обратный звонок.
 * Возвращает ошибки по полям; пустой объект означает, что данные корректны.
 */
export function validateCallback(input: CallbackInput): CallbackErrors {
    const errors: CallbackErrors = {};
    const nameError = validateName(input.name);
    if (nameError) {
        errors.name = nameError;
    }

    const phoneError = validatePhone(input.phone);
    if (phoneError) {
        errors.phone = phoneError;
    }

    const city = input.city?.trim() ?? "";
    if (city.length > 0 && city.length < MIN_CITY_LENGTH) {
        errors.city = "Укажите город: от 2 до 60 символов.";
    } else if (city.length > MAX_CITY_LENGTH) {
        errors.city = "Город слишком длинный: не больше 60 символов.";
    }

    if (input.source === "partners" || input.source === "designers") {
        if ((input.message?.trim().length ?? 0) > 100) errors.message = "Не больше 100 символов.";
        const company = input.company?.trim() ?? "";
        const email = input.email?.trim() ?? "";

        if (!company) {
            errors.company = "Укажите название компании.";
        } else if (company.length > MAX_COMPANY_LENGTH) {
            errors.company = "Название компании слишком длинное.";
        }

        if (
            !email ||
            email.length > MAX_EMAIL_LENGTH ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            errors.email = "Укажите корректный email.";
        }
    }

    if (!input.consent) {
        errors.consent = "Без согласия на обработку данных мы не сможем перезвонить.";
    }

    return errors;
}
