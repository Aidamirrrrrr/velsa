import { MAX_ITEM_QUANTITY } from "@/shared/config";
import { validateName, validatePhone } from "@/shared/lib/contact";

/** Позиция заказа, которую присылает клиент: только идентификаторы и количество. */
export type CheckoutItemInput = {
    productId: string;
    size?: string;
    quantity: number;
};

/** Контактные данные формы оформления. */
export type CheckoutContactInput = {
    name: string;
    phone: string;
    comment: string;
    consent: boolean;
};

export type CheckoutErrors = Partial<Record<"name" | "phone" | "comment" | "consent", string>>;

export const MAX_COMMENT_LENGTH = 1000;
/** Сколько разных позиций можно оформить одним заказом. */
export const MAX_ORDER_ITEMS = 50;

const MAX_PRODUCT_ID_LENGTH = 64;
const MAX_SIZE_LENGTH = 32;
const IDEMPOTENCY_KEY = /^[0-9a-f-]{36}$/i;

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

/**
 * Разбирает состав заказа из скрытого поля формы.
 * Цены и названия от клиента не принимаются: их сервер берёт из базы.
 * Возвращает `null`, если данные некорректны или заказ пуст.
 */
export function parseCheckoutItems(raw: unknown): CheckoutItemInput[] | null {
    if (typeof raw !== "string" || raw.length === 0 || raw.length > 20_000) {
        return null;
    }

    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return null;
    }

    if (!Array.isArray(data) || data.length === 0 || data.length > MAX_ORDER_ITEMS) {
        return null;
    }

    const items: CheckoutItemInput[] = [];
    const seen = new Set<string>();

    for (const entry of data) {
        if (typeof entry !== "object" || entry === null) {
            return null;
        }
        const { productId, size, quantity } = entry as Record<string, unknown>;

        if (
            typeof productId !== "string" ||
            productId.length === 0 ||
            productId.length > MAX_PRODUCT_ID_LENGTH
        ) {
            return null;
        }
        if (
            size !== undefined &&
            size !== null &&
            (typeof size !== "string" || size.length === 0 || size.length > MAX_SIZE_LENGTH)
        ) {
            return null;
        }
        if (
            typeof quantity !== "number" ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > MAX_ITEM_QUANTITY
        ) {
            return null;
        }

        const normalizedSize = typeof size === "string" ? size : undefined;
        const key = `${productId}::${normalizedSize ?? ""}`;
        if (seen.has(key)) {
            return null;
        }
        seen.add(key);
        items.push({ productId, size: normalizedSize, quantity });
    }

    return items;
}

/** Ключ попытки оформления, который генерирует форма (UUID). */
export function isValidIdempotencyKey(value: unknown): value is string {
    return typeof value === "string" && IDEMPOTENCY_KEY.test(value);
}
