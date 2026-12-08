/** Сколько товаров показываем на одной странице категории. */
export const CATALOG_PAGE_SIZE = 20;

/** Варианты сортировки каталога в порядке макета. */
export const SORT_OPTIONS = [
    { value: "popular", label: "По популярности" },
    { value: "price-asc", label: "Сначала дешевле" },
    { value: "price-desc", label: "Сначала дороже" },
    { value: "new", label: "Сначала новинки" },
] as const;

export type CatalogSort = (typeof SORT_OPTIONS)[number]["value"];

const SORT_VALUES = new Set<string>(SORT_OPTIONS.map((option) => option.value));

/** Проверяет сортировку из адреса и подставляет популярность для неизвестного значения. */
export function parseCatalogSort(value: string | string[] | undefined): CatalogSort {
    const normalized = Array.isArray(value) ? value[0] : value;
    return normalized && SORT_VALUES.has(normalized) ? (normalized as CatalogSort) : "popular";
}

/** Проверяет номер страницы из адреса: целое число не меньше единицы. */
export function parseCatalogPage(value: string | string[] | undefined): number {
    const normalized = Array.isArray(value) ? value[0] : value;
    if (!normalized) {
        return 1;
    }
    const page = Number.parseInt(normalized, 10);
    return Number.isFinite(page) && page > 0 ? page : 1;
}

/** Возвращает подпись выбранной сортировки. */
export function getSortLabel(sort: CatalogSort): string {
    return SORT_OPTIONS.find((option) => option.value === sort)?.label ?? SORT_OPTIONS[0].label;
}
