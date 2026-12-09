"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Позиция корзины. */
export type CartItem = {
    productId: string;
    slug: string;
    name: string;
    price: number;
    quantity: number;
    /** Размер товара; у старых позиций может отсутствовать. */
    size?: string;
    /** Снимок изображения; у старых позиций может отсутствовать. */
    imageUrl?: string | null;
    imageAlt?: string | null;
};

type CartState = {
    items: CartItem[];
    addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
    /**
     * Удаляет позицию. `undefined` удаляет все размеры товара,
     * `null` — только позицию без размера.
     */
    removeItem: (productId: string, size?: string | null) => void;
    setQuantity: (productId: string, quantity: number, size?: string) => void;
    clear: () => void;
};

/** Позиции одного товара с разными размерами не сливаются. */
function isSameItem(item: CartItem, productId: string, size?: string): boolean {
    return item.productId === productId && (item.size ?? "") === (size ?? "");
}

/**
 * Клиентское состояние корзины.
 * Сохраняется в `localStorage`, чтобы переживать перезагрузку страницы.
 */
export const useCartStore = create<CartState>()(
    persist(
        (set) => ({
            items: [],

            addItem: (item, quantity = 1) =>
                set((state) => {
                    const existing = state.items.find((cartItem) =>
                        isSameItem(cartItem, item.productId, item.size),
                    );

                    if (existing) {
                        return {
                            items: state.items.map((cartItem) =>
                                isSameItem(cartItem, item.productId, item.size)
                                    ? { ...cartItem, quantity: cartItem.quantity + quantity }
                                    : cartItem,
                            ),
                        };
                    }

                    return { items: [...state.items, { ...item, quantity }] };
                }),

            removeItem: (productId, size) =>
                set((state) => ({
                    items: state.items.filter((item) => {
                        if (item.productId !== productId) {
                            return true;
                        }
                        if (size === undefined) {
                            return false;
                        }
                        return (item.size ?? "") !== (size ?? "");
                    }),
                })),

            setQuantity: (productId, quantity, size) =>
                set((state) => ({
                    items: state.items
                        .map((item) =>
                            isSameItem(item, productId, size) ? { ...item, quantity } : item,
                        )
                        .filter((item) => item.quantity > 0),
                })),

            clear: () => set({ items: [] }),
        }),
        { name: "velsa-cart" },
    ),
);

/** Общее количество товаров в корзине. */
export const selectCartCount = (state: CartState): number =>
    state.items.reduce((total, item) => total + item.quantity, 0);

/** Суммарная стоимость корзины в рублях. */
export const selectCartTotal = (state: CartState): number =>
    state.items.reduce((total, item) => total + item.price * item.quantity, 0);
