import { beforeEach, describe, expect, it } from "vitest";

import { hydrateFavoritesStore, useFavoritesStore } from "@/features/toggle-favorite";

const storageKey = "velsa-favorites";

function saveFavorites(value: unknown) {
    localStorage.setItem(storageKey, JSON.stringify(value));
}

describe("модель избранного", () => {
    beforeEach(async () => {
        localStorage.clear();
        useFavoritesStore.setState({ productIds: [], hasHydrated: false });
        await hydrateFavoritesStore();
    });

    it("добавляет, повторно не дублирует и удаляет товар", () => {
        const { addFavorite, removeFavorite } = useFavoritesStore.getState();

        addFavorite("mattress-1");
        addFavorite("mattress-1");
        expect(useFavoritesStore.getState().productIds).toEqual(["mattress-1"]);

        removeFavorite("mattress-1");
        removeFavorite("mattress-1");
        expect(useFavoritesStore.getState().productIds).toEqual([]);
    });

    it("переключает товар между добавлением и удалением", () => {
        const { toggleFavorite } = useFavoritesStore.getState();

        toggleFavorite("mattress-1");
        expect(useFavoritesStore.getState().productIds).toEqual(["mattress-1"]);
        toggleFavorite("mattress-1");
        expect(useFavoritesStore.getState().productIds).toEqual([]);
    });

    it("восстанавливает уникальные непустые строковые идентификаторы", async () => {
        saveFavorites({
            state: { productIds: ["mattress-1", "mattress-1", "", 42, "mattress-2"] },
            version: 1,
        });

        await hydrateFavoritesStore();

        expect(useFavoritesStore.getState().productIds).toEqual(["mattress-1", "mattress-2"]);
        expect(useFavoritesStore.getState().hasHydrated).toBe(true);
    });

    it("сохраняет переключение, сделанное до завершения восстановления", async () => {
        useFavoritesStore.setState({ productIds: [], hasHydrated: false });
        saveFavorites({ state: { productIds: ["mattress-1"] }, version: 1 });

        useFavoritesStore.getState().toggleFavorite("mattress-2");
        await hydrateFavoritesStore();

        expect(useFavoritesStore.getState().productIds).toEqual(["mattress-1", "mattress-2"]);
    });

    it("игнорирует повреждённые сохранённые данные и заменяет их пустым списком", async () => {
        localStorage.setItem(storageKey, "{broken-json");

        await expect(hydrateFavoritesStore()).resolves.toBeUndefined();

        expect(useFavoritesStore.getState().productIds).toEqual([]);
        expect(JSON.parse(localStorage.getItem(storageKey) ?? "null")).toEqual({
            state: { productIds: [] },
            version: 1,
        });
    });

    it("игнорирует контейнер неподдерживаемой версии", async () => {
        saveFavorites({ state: { productIds: ["mattress-1"] }, version: 99 });

        await hydrateFavoritesStore();

        expect(useFavoritesStore.getState().productIds).toEqual([]);
        expect(JSON.parse(localStorage.getItem(storageKey) ?? "null")).toEqual({
            state: { productIds: [] },
            version: 1,
        });
    });
});
