"use client";
import { useSyncExternalStore } from "react";
import { changeSelection, compareLimit, normalizeSelection } from "./selection";

const key = "velsa-compare";
const server = { ids: [] as string[], loaded: false, message: "" };
let current = server;
const listeners = new Set<() => void>();
function emit(ids: string[], message = "") {
    current = { ids, loaded: true, message };
    for (const fn of listeners) fn();
}
function read() {
    try {
        const stored = localStorage.getItem(key);
        emit(stored && stored.length <= 1024 ? normalizeSelection(JSON.parse(stored)) : []);
    } catch {
        emit([]);
    }
}
function storage(event: StorageEvent) {
    if (event.key === key || event.key === null) read();
}
function subscribe(fn: () => void) {
    listeners.add(fn);
    if (listeners.size === 1) {
        window.addEventListener("storage", storage);
        if (!current.loaded) read();
    }
    return () => {
        listeners.delete(fn);
        if (!listeners.size) window.removeEventListener("storage", storage);
    };
}
export function useComparison() {
    return useSyncExternalStore(
        subscribe,
        () => current,
        () => server,
    );
}
export function replaceSelection(input: string[], message = "") {
    const ids = normalizeSelection(input);
    try {
        localStorage.setItem(key, JSON.stringify(ids));
    } catch {
        message = "Список доступен только до обновления страницы.";
    }
    emit(ids, message);
}
export function toggleComparison(id: string) {
    const { ids } = current;
    if (ids.length >= compareLimit && !ids.includes(id)) {
        emit(ids, "Можно сравнить не больше четырёх товаров. Уберите один из списка.");
        return;
    }
    replaceSelection(
        changeSelection(ids, id),
        ids.includes(id) ? "Товар убран из сравнения." : "Товар добавлен в сравнение.",
    );
}
