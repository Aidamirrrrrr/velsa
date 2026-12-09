import type { CartItem } from "@/entities/cart";

/** Ключ позиции корзины: товар и размер. */
export function getCartItemKey(item: Pick<CartItem, "productId" | "size">): string {
    return `${item.productId}::${item.size ?? ""}`;
}

/** Стоимость переданных позиций. */
export function sumCartItems(items: CartItem[]): number {
    return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

/** Суммарное количество единиц в переданных позициях. */
export function countCartItems(items: CartItem[]): number {
    return items.reduce((count, item) => count + item.quantity, 0);
}
