"use client";

import { create } from "zustand";
import {
    createJSONStorage,
    persist,
    type PersistStorage,
    type StateStorage,
} from "zustand/middleware";

type FavoritesState = {
    productIds: string[];
    hasHydrated: boolean;
    addFavorite: (productId: string) => void;
    removeFavorite: (productId: string) => void;
    toggleFavorite: (productId: string) => void;
};

type PersistedFavorites = Pick<FavoritesState, "productIds">;

const storageName = "velsa-favorites";
const storageVersion = 1;

const fallbackStorage: PersistStorage<PersistedFavorites> = {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
};

function sanitizeProductIds(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return [
        ...new Set(value.filter((id): id is string => typeof id === "string" && id.trim() !== "")),
    ];
}

function isSupportedStorageValue(value: unknown): boolean {
    if (typeof value !== "object" || value === null || !("state" in value)) {
        return false;
    }

    return "version" in value && value.version === storageVersion;
}

const safeLocalStorage: StateStorage = {
    getItem(name) {
        try {
            const value = window.localStorage.getItem(name);
            if (value === null) {
                return null;
            }

            if (!isSupportedStorageValue(JSON.parse(value) as unknown)) {
                window.localStorage.removeItem(name);
                return null;
            }

            return value;
        } catch {
            try {
                window.localStorage.removeItem(name);
            } catch {
                // Storage may be disabled by the browser; favorites still work in memory.
            }
            return null;
        }
    },
    setItem(name, value) {
        try {
            window.localStorage.setItem(name, value);
        } catch {
            // Storage may be disabled by the browser; favorites still work in memory.
        }
    },
    removeItem(name) {
        try {
            window.localStorage.removeItem(name);
        } catch {
            // Storage may be disabled by the browser.
        }
    },
};

let hydrationPromise: Promise<void> | undefined;

function deferUntilHydrated(action: () => void): boolean {
    if (useFavoritesStore.getState().hasHydrated) {
        return false;
    }

    void hydrateFavoritesStore().then(action);
    return true;
}

export const useFavoritesStore = create<FavoritesState>()(
    persist(
        (set, get) => ({
            productIds: [],
            hasHydrated: false,
            addFavorite: (productId) => {
                if (deferUntilHydrated(() => get().addFavorite(productId))) {
                    return;
                }

                set((state) => ({
                    productIds: state.productIds.includes(productId)
                        ? state.productIds
                        : [...state.productIds, productId],
                }));
            },
            removeFavorite: (productId) => {
                if (deferUntilHydrated(() => get().removeFavorite(productId))) {
                    return;
                }

                set((state) => ({
                    productIds: state.productIds.filter((id) => id !== productId),
                }));
            },
            toggleFavorite: (productId) => {
                if (deferUntilHydrated(() => get().toggleFavorite(productId))) {
                    return;
                }

                set((state) => ({
                    productIds: state.productIds.includes(productId)
                        ? state.productIds.filter((id) => id !== productId)
                        : [...state.productIds, productId],
                }));
            },
        }),
        {
            name: storageName,
            version: storageVersion,
            storage:
                createJSONStorage<PersistedFavorites>(() => safeLocalStorage) ?? fallbackStorage,
            partialize: ({ productIds }) => ({ productIds }),
            merge: (persistedState, currentState) => ({
                ...currentState,
                productIds: sanitizeProductIds(
                    (persistedState as Partial<PersistedFavorites> | undefined)?.productIds,
                ),
            }),
            skipHydration: true,
        },
    ),
);

/** Восстанавливает список один раз после клиентского монтирования. */
export function hydrateFavoritesStore(): Promise<void> {
    if (hydrationPromise) {
        return hydrationPromise;
    }

    hydrationPromise = Promise.resolve(useFavoritesStore.persist.rehydrate())
        .catch(() => undefined)
        .then(() => {
            useFavoritesStore.setState({ hasHydrated: true });
            hydrationPromise = undefined;
        });

    return hydrationPromise;
}
