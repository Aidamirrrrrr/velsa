"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import styles from "./tabs.module.css";

export type TabItem = {
    value: string;
    label: ReactNode;
    content: ReactNode;
    disabled?: boolean;
};

export type TabsProps = {
    items: TabItem[];
    /** Управляемый режим: выбранная вкладка задаётся родителем. */
    value?: string;
    /** Неуправляемый режим: начальная вкладка, по умолчанию первая доступная. */
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Доступное имя списка вкладок. */
    "aria-label"?: string;
    className?: string;
};

/**
 * Вкладки с автоматической активацией и roving tabindex.
 * Панели присутствуют в разметке всегда: скрытые получают `hidden`.
 */
export function Tabs({
    items,
    value,
    defaultValue,
    onValueChange,
    "aria-label": ariaLabel,
    className,
}: TabsProps) {
    const baseId = useId();
    const firstEnabled = items.find((item) => !item.disabled)?.value;
    const [inner, setInner] = useState(defaultValue);
    const requested = value ?? inner;
    // Выбранное значение должно указывать на существующую доступную вкладку,
    // иначе ни одна вкладка не попадёт в порядок табуляции.
    const current = items.some((item) => item.value === requested && !item.disabled)
        ? requested
        : firstEnabled;
    const refs = useRef(new Map<string, HTMLButtonElement>());

    function select(next: string) {
        if (value === undefined) setInner(next);
        onValueChange?.(next);
        refs.current.get(next)?.focus();
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const enabled = items.filter((item) => !item.disabled);
        if (enabled.length === 0) return;
        // При controlled value родитель может применить выбор позже движения фокуса.
        const focusedIndex = enabled.findIndex(
            (item) => refs.current.get(item.value) === event.target,
        );
        const index =
            focusedIndex >= 0 ? focusedIndex : enabled.findIndex((item) => item.value === current);
        let target: TabItem | undefined;
        if (event.key === "ArrowRight") target = enabled[(index + 1) % enabled.length];
        else if (event.key === "ArrowLeft")
            target = enabled[(index - 1 + enabled.length) % enabled.length];
        else if (event.key === "Home") target = enabled[0];
        else if (event.key === "End") target = enabled[enabled.length - 1];
        if (!target) return;
        event.preventDefault();
        select(target.value);
    }

    return (
        <div className={[styles.tabs, className].filter(Boolean).join(" ")}>
            <div
                role="tablist"
                aria-label={ariaLabel}
                className={styles.tabs__list}
                onKeyDown={onKeyDown}
            >
                {items.map((item) => {
                    const selected = item.value === current;
                    return (
                        <button
                            key={item.value}
                            ref={(node) => {
                                if (node) refs.current.set(item.value, node);
                                else refs.current.delete(item.value);
                            }}
                            type="button"
                            role="tab"
                            id={`${baseId}-tab-${item.value}`}
                            aria-selected={selected}
                            aria-controls={`${baseId}-panel-${item.value}`}
                            aria-disabled={item.disabled || undefined}
                            tabIndex={selected ? 0 : -1}
                            className={styles.tabs__tab}
                            onClick={() => {
                                if (!item.disabled) select(item.value);
                            }}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>
            {items.map((item) => (
                <div
                    key={item.value}
                    role="tabpanel"
                    id={`${baseId}-panel-${item.value}`}
                    aria-labelledby={`${baseId}-tab-${item.value}`}
                    hidden={item.value !== current}
                    tabIndex={item.value === current ? 0 : undefined}
                    className={styles.tabs__panel}
                >
                    {item.content}
                </div>
            ))}
        </div>
    );
}
