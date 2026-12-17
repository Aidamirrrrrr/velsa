import type { CartItem } from "./cartStore";

type CartLine = Pick<CartItem, "productId" | "size" | "quantity">;
const prefix = "#selected=";
const lineKey = ({ productId, size }: CartLine) => JSON.stringify([productId, size ?? null]);
const identity = ({ productId, size, quantity }: CartLine) => [productId, size ?? null, quantity];

/**
 * Фрагмент не отправляется серверу. Это выбор позиций, а не цена или
 * подтверждение наличия. При изменении корзины не расширяем выбор автоматически.
 */
export function checkoutHref(all: readonly CartLine[], selected: readonly CartLine[]): string {
    return all.length === selected.length
        ? "/checkout"
        : "/checkout" + prefix + encodeURIComponent(JSON.stringify(selected.map(identity)));
}

export function checkoutSelection<T extends CartLine>(items: T[], fragment: string): T[] | null {
    if (!fragment) return items;
    if (!fragment.startsWith(prefix) || fragment.length > 64000) return null;
    try {
        const list: unknown = JSON.parse(decodeURIComponent(fragment.slice(prefix.length)));
        if (!Array.isArray(list) || !list.length || list.length > items.length) return null;
        const keys = new Set(list.map((item) => JSON.stringify(item)));
        const chosen = items.filter((item) => keys.has(JSON.stringify(identity(item))));
        return chosen.length === list.length && keys.size === list.length ? chosen : null;
    } catch {
        return null;
    }
}

export function remainingCart(items: CartItem[], ordered: readonly CartLine[]): CartItem[] {
    const counts = new Map(ordered.map((item) => [lineKey(item), item.quantity]));
    return items.flatMap((item) => {
        const count = counts.get(lineKey(item));
        if (!count) return [item];
        return count >= item.quantity ? [] : [{ ...item, quantity: item.quantity - count }];
    });
}
