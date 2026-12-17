/** Длина имени в формах: от 2 до 60 символов после обрезки пробелов. */
export const NAME_LENGTH = { min: 2, max: 60 } as const;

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

/** Проверяет имя; возвращает текст ошибки или `undefined`. */
export function validateName(value: string): string | undefined {
    const name = value.trim();
    if (name.length < NAME_LENGTH.min) {
        return "Укажите имя: не меньше двух символов.";
    }
    if (name.length > NAME_LENGTH.max) {
        return "Имя слишком длинное: не больше 60 символов.";
    }
    return undefined;
}

/** Проверяет российский номер телефона; возвращает текст ошибки или `undefined`. */
export function validatePhone(value: string): string | undefined {
    return /^7\d{10}$/.test(normalizePhone(value))
        ? undefined
        : "Укажите российский номер телефона из 11 цифр.";
}
