import type { AnchorHTMLAttributes, ReactNode } from "react";

export type NavigationItem = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
    label: string;
    current?: boolean;
};

export function Navigation({
    label,
    items,
    className,
}: {
    label: string;
    items: NavigationItem[];
    className?: string;
}) {
    return (
        <nav aria-label={label} className={className}>
            <ul className="ui-navigation">
                {items.map(({ current, href, label: itemLabel, ...linkProps }) => (
                    <li key={href}>
                        <a {...linkProps} href={href} aria-current={current ? "page" : undefined}>
                            {itemLabel}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

export function Pagination({
    page,
    pageCount,
    onPageChange,
    label = "Страницы",
}: {
    page: number;
    pageCount: number;
    onPageChange: (page: number) => void;
    label?: string;
}) {
    const safePage = Math.min(Math.max(1, page), Math.max(1, pageCount));
    return (
        <nav aria-label={label} className="ui-pagination">
            <button
                type="button"
                aria-label="Предыдущая страница"
                disabled={safePage <= 1}
                onClick={() => onPageChange(safePage - 1)}
            >
                ‹
            </button>
            {Array.from({ length: Math.max(0, pageCount) }, (_, index) => index + 1).map(
                (number) => (
                    <button
                        key={number}
                        type="button"
                        aria-label={String(number)}
                        aria-current={number === safePage ? "page" : undefined}
                        onClick={() => onPageChange(number)}
                    >
                        {number}
                    </button>
                ),
            )}
            <button
                type="button"
                aria-label="Следующая страница"
                disabled={safePage >= pageCount}
                onClick={() => onPageChange(safePage + 1)}
            >
                ›
            </button>
        </nav>
    );
}

export function Dropdown({
    label,
    children,
    className,
}: {
    label: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <details className={["ui-dropdown", className].filter(Boolean).join(" ")}>
            <summary>{label}</summary>
            <div className="ui-dropdown__content">{children}</div>
        </details>
    );
}
