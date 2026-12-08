/** Элемент хлебных крошек. */
export type BreadcrumbItem = {
    href: string;
    label: string;
};

/**
 * Строит адрес страницы каталога, сохраняя сортировку и номер страницы.
 * Значения по умолчанию в адрес не попадают, чтобы ссылки оставались короткими.
 */
export function buildCatalogHref(
    slug: string,
    options: { sort?: string; page?: number } = {},
): string {
    const params = new URLSearchParams();
    if (options.sort && options.sort !== "popular") {
        params.set("sort", options.sort);
    }
    if (options.page && options.page > 1) {
        params.set("page", String(options.page));
    }
    const query = params.toString();
    return query ? `/catalog/${slug}?${query}` : `/catalog/${slug}`;
}

/** Форматирует цену в рублях с пробелом между разрядами. */
export function formatPrice(value: number): string {
    return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
}

/** Склоняет слово «товар» для счётчика. */
export function pluralizeProducts(count: number): string {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) {
        return `${count} товар`;
    }
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
        return `${count} товара`;
    }
    return `${count} товаров`;
}
