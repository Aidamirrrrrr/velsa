import NextLink from "next/link";

import styles from "./Breadcrumbs.module.css";

export type BreadcrumbsProps = {
    items: { href: string; label: string }[];
    /** Доступное имя навигации. */
    label?: string;
    className?: string;
};

/**
 * Хлебные крошки страницы.
 * Последний элемент помечается `aria-current="page"` и не является ссылкой для экранных читалок.
 */
export function Breadcrumbs({ items, label = "Хлебные крошки", className }: BreadcrumbsProps) {
    return (
        <nav
            aria-label={label}
            className={[styles.breadcrumbs, className].filter(Boolean).join(" ")}
        >
            <ol className={styles["breadcrumbs__list"]}>
                {items.map((item, index) => {
                    const isCurrent = index === items.length - 1;
                    return (
                        <li className={styles["breadcrumbs__item"]} key={item.href}>
                            <NextLink
                                className={styles["breadcrumbs__link"]}
                                href={item.href}
                                aria-current={isCurrent ? "page" : undefined}
                            >
                                {item.label}
                            </NextLink>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
