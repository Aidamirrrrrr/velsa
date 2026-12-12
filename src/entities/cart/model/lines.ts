import { MAX_ITEM_QUANTITY } from "@/shared/config";
/** Позиция заказа, которую присылает клиент: только идентификаторы и количество. */
export type CheckoutItemInput = {
    productId: string;
    size?: string;
    quantity: number;
};

/** Сколько разных позиций можно оформить одним заказом. */
export const MAX_ORDER_ITEMS = 50;

const MAX_PRODUCT_ID_LENGTH = 64;
const MAX_SIZE_LENGTH = 32;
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
        const key = JSON.stringify([productId, normalizedSize]);
        if (seen.has(key)) {
            return null;
        }
        seen.add(key);
        items.push({ productId, size: normalizedSize, quantity });
    }

    return items;
}
