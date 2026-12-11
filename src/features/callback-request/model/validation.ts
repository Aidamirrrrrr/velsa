import type { CallbackSource } from "./sources";

/** Поля заявки на обратный звонок. */
export type CallbackInput = {
    name: string;
    phone: string;
    /** Город необязателен: форма каталога его не собирает. */
    city?: string;
    company?: string;
    email?: string;
    source?: CallbackSource;
    consent: boolean;
};

/** Ошибки полей заявки. */
export type CallbackErrors = Partial<
    Record<"name" | "city" | "phone" | "consent" | "company" | "email", string>
>;

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;
const MIN_CITY_LENGTH = 2;
const MAX_CITY_LENGTH = 60;
const MAX_COMPANY_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const PHONE_DIGITS = 11;

/**
 * Оставляет в номере только цифры и приводит российский номер к формату `7XXXXXXXXXX`.
 * Десятизначный номер без кода страны получает префикс `7`.
 */
export function normalizePhone(value: string): string {
    const digits = value.replace(/\D/g, "");
    if (digits.length === 10 && digits.startsWith("9")) {
        return `7${digits}`;
    }
    if (digits.length === PHONE_DIGITS && digits.startsWith("8")) {
        return `7${digits.slice(1)}`;
    }
    return digits;
}

/**
 * Проверяет заявку на обратный звонок.
 * Возвращает ошибки по полям; пустой объект означает, что данные корректны.
 */
export function validateCallback(input: CallbackInput): CallbackErrors {
    const errors: CallbackErrors = {};
    const name = input.name.trim();

    if (name.length < MIN_NAME_LENGTH) {
        errors.name = "Укажите имя: не меньше двух символов.";
    } else if (name.length > MAX_NAME_LENGTH) {
        errors.name = "Имя слишком длинное: не больше 60 символов.";
    }

    const phone = normalizePhone(input.phone);
    if (!/^7\d{10}$/.test(phone)) {
        errors.phone = "Укажите российский номер телефона из 11 цифр.";
    }

    const city = input.city?.trim() ?? "";
    if (city.length > 0 && city.length < MIN_CITY_LENGTH) {
        errors.city = "Укажите город: от 2 до 60 символов.";
    } else if (city.length > MAX_CITY_LENGTH) {
        errors.city = "Город слишком длинный: не больше 60 символов.";
    }

    if (input.source === "partners" || input.source === "designers") {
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
