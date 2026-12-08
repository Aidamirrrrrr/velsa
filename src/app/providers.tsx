"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";

import { makeStore, type AppStore } from "@/shared/store";

type ProvidersProps = {
    children: ReactNode;
};

/**
 * Клиентские провайдеры приложения.
 * Создаёт Redux-стор один раз на жизненный цикл клиентского дерева.
 */
export function Providers({ children }: ProvidersProps) {
    const [store] = useState<AppStore>(() => makeStore());

    return <Provider store={store}>{children}</Provider>;
}
