import { normalizePhone, validateName, validatePhone } from "@/shared/lib/contact";

/** Поля заявки на обратный звонок. */
export type CallbackInput = {
    name: string;
    phone: string;
    /** Город необязателен: форма каталога его не собирает. */
    city?: string;
    consent: boolean;
};

/** Ошибки полей заявки. */
export type CallbackErrors = Partial<Record<"name" | "city" | "phone" | "consent", string>>;

const MIN_CITY_LENGTH = 2;
const MAX_CITY_LENGTH = 60;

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

    if (!input.consent) {
        errors.consent = "Без согласия на обработку данных мы не сможем перезвонить.";
    }

    return errors;
}
