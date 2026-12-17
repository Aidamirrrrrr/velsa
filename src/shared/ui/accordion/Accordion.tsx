import type { ReactNode } from "react";

import styles from "./accordion.module.css";

export type AccordionItem = {
    id: string;
    title: ReactNode;
    content: ReactNode;
    defaultOpen?: boolean;
};

export type AccordionProps = {
    items: AccordionItem[];
    /** Если задано, одновременно раскрыт только один раздел (общий атрибут `name`). */
    exclusiveName?: string;
    className?: string;
};

/**
 * Аккордеон на нативных `details` и `summary`: содержимое всех разделов
 * остаётся в серверной разметке, работает без JavaScript.
 */
export function Accordion({ items, exclusiveName, className }: AccordionProps) {
    return (
        <div className={[styles.accordion, className].filter(Boolean).join(" ")}>
            {items.map((item) => (
                <details
                    key={item.id}
                    name={exclusiveName}
                    open={item.defaultOpen}
                    className={styles.accordion__item}
                >
                    <summary className={styles.accordion__summary}>{item.title}</summary>
                    <div className={styles.accordion__content}>{item.content}</div>
                </details>
            ))}
        </div>
    );
}
