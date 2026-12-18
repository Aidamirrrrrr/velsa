"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Не включаем управление с клиентским обработчиком до готовности React. */
export function useHydrated() {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false,
    );
}
