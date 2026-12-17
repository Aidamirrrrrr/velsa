import { getMaxPurchasableQuantity, getProductAvailability } from "@/entities/product";

import type { CheckoutItemInput } from "./validation";

/** Данные товара из базы, нужные для расчёта заказа. */
export type OrderProductRecord = {
    id: string;
    name: string;
    price: number;
    stock: number;
    preorder: boolean;
    variants: { size: string; price: number }[];
};

export type OrderLine = {
    productId: string;
    name: string;
    size: string | null;
    price: number;
    quantity: number;
    preorder: boolean;
};

export type BuiltOrder =
    { ok: true; lines: OrderLine[]; total: number } | { ok: false; message: string };

/**
 * Пересчитывает заказ по данным базы: цена берётся из размера или товара,
 * наличие и допустимое количество — из остатков. Цены от клиента не используются.
 */
export function buildOrder(
    items: readonly CheckoutItemInput[],
    products: readonly OrderProductRecord[],
): BuiltOrder {
    const byId = new Map(products.map((product) => [product.id, product]));
    const lines: OrderLine[] = [];
    const ordered = new Map<string, number>();

    for (const item of items) {
        const product = byId.get(item.productId);
        if (!product) {
            return {
                ok: false,
                message: "Некоторых товаров уже нет в каталоге. Обновите корзину.",
            };
        }

        if (product.variants.length > 0 && item.size === undefined) {
            return {
                ok: false,
                message: `Удалите «${product.name}» из корзины, выберите размер в карточке товара и добавьте его заново.`,
            };
        }

        let price = product.price;
        if (item.size !== undefined) {
            const variant = product.variants.find(({ size }) => size === item.size);
            if (!variant) {
                return {
                    ok: false,
                    message: `Размер ${item.size} для «${product.name}» больше недоступен. Обновите корзину.`,
                };
            }
            price = variant.price;
        }

        const availability = getProductAvailability(product);
        if (availability === "out_of_stock") {
            return { ok: false, message: `«${product.name}» закончился. Удалите его из корзины.` };
        }

        const max = getMaxPurchasableQuantity(product);
        const accumulated = (ordered.get(item.productId) ?? 0) + item.quantity;
        ordered.set(item.productId, accumulated);
        if (item.quantity > max || (product.stock > 0 && accumulated > product.stock)) {
            return {
                ok: false,
                message: `«${product.name}» доступно не больше ${max} шт. Измените количество в корзине.`,
            };
        }

        lines.push({
            productId: product.id,
            name: product.name,
            size: item.size ?? null,
            price,
            quantity: item.quantity,
            preorder: availability === "preorder",
        });
    }

    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    if (!Number.isSafeInteger(total) || total <= 0 || total > 2147483647)
        return { ok: false, message: "Проверьте сумму и количество товаров." };
    return { ok: true, lines, total };
}
