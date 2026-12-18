"use client";
import { useId, useState, useRef, type KeyboardEvent, type ReactNode } from "react";
import styles from "./Tabs.module.css";

/** Вкладки одного экрана. Для переходов по адресам используется Navigation. */
export function Tabs({
    label,
    items,
}: {
    label: string;
    items: readonly { label: string; content: ReactNode }[];
}) {
    const id = useId();
    const [chosen, setChosen] = useState(0);
    const buttons = useRef<Array<HTMLButtonElement | null>>([]);
    if (!items.length) return null;
    const active = Math.min(chosen, items.length - 1);
    function key(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        const target =
            event.key === "ArrowRight"
                ? (index + 1) % items.length
                : event.key === "ArrowLeft"
                  ? (index + items.length - 1) % items.length
                  : event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? items.length - 1
                      : null;
        if (target === null) return;
        event.preventDefault();
        setChosen(target);
        buttons.current[target]?.focus();
    }
    return (
        <div className={styles.tabs}>
            <div role="tablist" aria-label={label} className={styles.tabs__list}>
                {items.map((item, index) => (
                    <button
                        type="button"
                        ref={(element) => {
                            buttons.current[index] = element;
                        }}
                        key={item.label}
                        id={id + "-tab-" + index}
                        role="tab"
                        aria-selected={index === active}
                        tabIndex={active === index ? 0 : -1}
                        aria-controls={id + "-panel-" + index}
                        onClick={() => setChosen(index)}
                        onKeyDown={(event) => key(event, index)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
            {items.map((item, index) => (
                <div
                    key={item.label}
                    id={id + "-panel-" + index}
                    role="tabpanel"
                    aria-labelledby={id + "-tab-" + index}
                    tabIndex={0}
                    hidden={index !== active}
                >
                    {item.content}
                </div>
            ))}
        </div>
    );
}
