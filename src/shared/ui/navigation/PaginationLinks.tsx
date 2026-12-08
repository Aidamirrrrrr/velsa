import { Icon } from "../icon";

export type PaginationLinksProps = {
    page: number;
    pageCount: number;
    /** Ссылка на страницу; выполняется на сервере, поэтому пагинация работает без JavaScript. */
    getHref: (page: number) => string;
    label?: string;
};

type PageItem = number | "ellipsis-start" | "ellipsis-end";

/** Сжимает длинный набор страниц, оставляя первую, последнюю, текущую и соседние. */
function buildPageItems(page: number, pageCount: number): PageItem[] {
    if (pageCount <= 7) {
        return Array.from({ length: pageCount }, (_, index) => index + 1);
    }

    const items: PageItem[] = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(pageCount - 1, page + 1);

    if (start > 2) {
        items.push("ellipsis-start");
    }
    for (let number = start; number <= end; number += 1) {
        items.push(number);
    }
    if (end < pageCount - 1) {
        items.push("ellipsis-end");
    }
    items.push(pageCount);
    return items;
}

/**
 * Пагинация ссылками для серверных страниц.
 * Каждая страница — отдельный адрес, поэтому поисковики и пользователи без JavaScript
 * получают полный список страниц.
 */
export function PaginationLinks({
    page,
    pageCount,
    getHref,
    label = "Страницы",
}: PaginationLinksProps) {
    if (pageCount <= 1) {
        return null;
    }

    const safePage = Math.min(Math.max(1, page), pageCount);
    const items = buildPageItems(safePage, pageCount);

    return (
        <nav aria-label={label} className="ui-pagination">
            {safePage > 1 ? (
                <a href={getHref(safePage - 1)} aria-label="Предыдущая страница">
                    <Icon name="arrow-chevron-left" size={16} />
                </a>
            ) : (
                <span className="ui-pagination__disabled" aria-hidden="true">
                    <Icon name="arrow-chevron-left" size={16} />
                </span>
            )}
            {items.map((item) =>
                typeof item === "number" ? (
                    <a
                        key={item}
                        href={getHref(item)}
                        aria-label={String(item)}
                        aria-current={item === safePage ? "page" : undefined}
                    >
                        {item}
                    </a>
                ) : (
                    <span className="ui-pagination__ellipsis" key={item} aria-hidden="true">
                        …
                    </span>
                ),
            )}
            {safePage < pageCount ? (
                <a href={getHref(safePage + 1)} aria-label="Следующая страница">
                    <Icon name="arrow-chevron-right-2" size={16} />
                </a>
            ) : (
                <span className="ui-pagination__disabled" aria-hidden="true">
                    <Icon name="arrow-chevron-right-2" size={16} />
                </span>
            )}
        </nav>
    );
}
