"use client";

import { useEffect } from "react";

import { hydrateFavoritesStore } from "./favoritesStore";

/** Запускает восстановление избранного только в браузере после монтирования. */
export function useFavoritesHydration(): void {
    useEffect(() => {
        void hydrateFavoritesStore();
    }, []);
}
