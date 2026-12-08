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
};

type CartState = {
    items: CartItem[];
    addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
    removeItem: (productId: string) => void;
    setQuantity: (productId: string, quantity: number) => void;
    clear: () => void;
};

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
                    const existing = state.items.find(
                        (cartItem) => cartItem.productId === item.productId,
                    );

                    if (existing) {
                        return {
                            items: state.items.map((cartItem) =>
                                cartItem.productId === item.productId
                                    ? { ...cartItem, quantity: cartItem.quantity + quantity }
                                    : cartItem,
                            ),
                        };
                    }

                    return { items: [...state.items, { ...item, quantity }] };
                }),

            removeItem: (productId) =>
                set((state) => ({
                    items: state.items.filter((item) => item.productId !== productId),
                })),

            setQuantity: (productId, quantity) =>
                set((state) => ({
                    items: state.items
                        .map((item) =>
                            item.productId === productId ? { ...item, quantity } : item,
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
