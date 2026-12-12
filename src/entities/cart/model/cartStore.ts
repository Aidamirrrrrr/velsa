"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { MAX_ITEM_QUANTITY } from "@/shared/config";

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
    /** Возвращает фактическую прибавку. Подтверждённый остаток общий для всех размеров. */
    addItem: (item: Omit<CartItem, "quantity">, quantity?: number, stockLimit?: number) => number;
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
        (set, get) => ({
            items: [],

            addItem: (item, quantity = 1, stockLimit) => {
                if (!Number.isSafeInteger(quantity) || quantity <= 0) {
                    return 0;
                }

                // Читаем актуальные позиции после серверной проверки, не до запроса.
                const state = get();
                const { items } = state;
                const existing = items.find((row) => isSameItem(row, item.productId, item.size));
                let added = Math.min(quantity, MAX_ITEM_QUANTITY - (existing?.quantity ?? 0));

                if (stockLimit !== undefined) {
                    const inCart = selectProductQuantity(state, item.productId);
                    added = Math.min(added, stockLimit - inCart);
                }

                if (!Number.isSafeInteger(added) || added <= 0) {
                    return 0;
                }

                set({
                    items: existing
                        ? items.map((row) =>
                              row === existing ? { ...row, quantity: row.quantity + added } : row,
                          )
                        : [...items, { ...item, quantity: added }],
                });
                return added;
            },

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

            setQuantity: (productId, quantity, size) => {
                if (!Number.isSafeInteger(quantity)) {
                    return;
                }
                const next = Math.min(quantity, MAX_ITEM_QUANTITY);
                set((state) => ({
                    items: state.items
                        .map((item) =>
                            isSameItem(item, productId, size) ? { ...item, quantity: next } : item,
                        )
                        .filter((item) => item.quantity > 0),
                }));
            },

            clear: () => set({ items: [] }),
        }),
        { name: "velsa-cart" },
    ),
);

/** Количество одного товара во всех размерах, включая старые позиции без размера. */
export const selectProductQuantity = (state: CartState, productId: string): number =>
    state.items.reduce((sum, row) => (row.productId === productId ? sum + row.quantity : sum), 0);

/** Общее количество товаров в корзине. */
export const selectCartCount = (state: CartState): number =>
    state.items.reduce((total, item) => total + item.quantity, 0);

/** Суммарная стоимость корзины в рублях. */
export const selectCartTotal = (state: CartState): number =>
    state.items.reduce((total, item) => total + item.price * item.quantity, 0);
