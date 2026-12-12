export { parseCheckoutItems, MAX_ORDER_ITEMS, type CheckoutItemInput } from "@/entities/cart";
import { validateName, validatePhone } from "@/shared/lib/contact";
/** Контактные данные формы оформления. */
export type CheckoutContactInput = {
    name: string;
    phone: string;
    comment: string;
    consent: boolean;
};

export type CheckoutErrors = Partial<
    Record<"name" | "phone" | "comment" | "consent" | "offerConsent", string>
>;

export const MAX_COMMENT_LENGTH = 1000;
const IDEMPOTENCY_KEY = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** Проверяет контактные данные; пустой объект — данные корректны. */
export function validateCheckoutContact(input: CheckoutContactInput): CheckoutErrors {
    const errors: CheckoutErrors = {};

    const nameError = validateName(input.name);
    if (nameError) {
        errors.name = nameError;
    }

    const phoneError = validatePhone(input.phone);
    if (phoneError) {
        errors.phone = phoneError;
    }

    if (input.comment.trim().length > MAX_COMMENT_LENGTH) {
        errors.comment = "Комментарий слишком длинный: не больше 1000 символов.";
    }

    if (!input.consent) {
        errors.consent = "Без согласия на обработку данных мы не сможем оформить заказ.";
    }

    return errors;
}

/** Ключ попытки оформления, который генерирует форма (UUID). */
export function isValidIdempotencyKey(value: unknown): value is string {
    return typeof value === "string" && IDEMPOTENCY_KEY.test(value);
}
