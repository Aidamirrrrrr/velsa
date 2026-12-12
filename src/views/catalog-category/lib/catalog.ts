import { type CatalogSort } from "../config/catalog";

/** Элемент хлебных крошек. */
export type BreadcrumbItem = {
    href: string;
    label: string;
};

/** Выбранные фильтры каталога. */
export type CatalogFilters = {
    minPrice?: number;
    maxPrice?: number;
    /** Только для исправления формы: не участвует в запросе, сортировке и пагинации. */
    rejectedPriceRange?: { minPrice: number; maxPrice: number };
    firmness: string[];
    size: string[];
};

/** Повторяемые и одиночные query-параметры страницы каталога. */
export type CatalogFilterParams = {
    minPrice?: string | string[];
    maxPrice?: string | string[];
    firmness?: string | string[];
    size?: string | string[];
};

const MAX_FACET_VALUES = 20;
const MAX_FILTER_PRICE = 1_000_000_000;

function firstValue(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

function parsePrice(value: string | undefined): number | undefined {
    if (!value || !/^\d+$/.test(value)) {
        return undefined;
    }
    const price = Number(value);
    return Number.isSafeInteger(price) && price <= MAX_FILTER_PRICE ? price : undefined;
}

function parseFacetValues(value: string | string[] | undefined, allowedValues: string[]): string[] {
    const allowed = new Set(allowedValues);
    const values = Array.isArray(value) ? value.slice(0, MAX_FACET_VALUES) : [value];
    return [
        ...new Set(values.filter((item): item is string => Boolean(item && allowed.has(item)))),
    ];
}

/** Проверяет, выбрал ли пользователь хотя бы один фильтр каталога. */
export function hasActiveCatalogFilters(filters: CatalogFilters): boolean {
    return (
        filters.minPrice !== undefined ||
        filters.maxPrice !== undefined ||
        filters.firmness.length > 0 ||
        filters.size.length > 0
    );
}

/** Нормализует недоверенные параметры фильтров по значениям фасетов категории. */
export function parseCatalogFilters(
    params: CatalogFilterParams,
    facets: { firmness: string[]; size: string[] },
): CatalogFilters {
    let minPrice = parsePrice(firstValue(params.minPrice));
    let maxPrice = parsePrice(firstValue(params.maxPrice));
    let rejectedPriceRange: CatalogFilters["rejectedPriceRange"];

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        rejectedPriceRange = { minPrice, maxPrice };
        minPrice = undefined;
        maxPrice = undefined;
    }

    return {
        minPrice,
        maxPrice,
        rejectedPriceRange,
        firmness: parseFacetValues(params.firmness, facets.firmness),
        size: parseFacetValues(params.size, facets.size),
    };
}

/**
 * Строит адрес страницы каталога, сохраняя сортировку, фильтры и страницу.
 * Значения по умолчанию в адрес не попадают, чтобы ссылки оставались короткими.
 */
export function buildCatalogHref(
    slug: string,
    options: { sort?: CatalogSort | string; page?: number; filters?: CatalogFilters } = {},
): string {
    const params = new URLSearchParams();
    if (options.sort && options.sort !== "popular") {
        params.set("sort", options.sort);
    }
    if (options.filters?.minPrice !== undefined) {
        params.set("minPrice", String(options.filters.minPrice));
    }
    if (options.filters?.maxPrice !== undefined) {
        params.set("maxPrice", String(options.filters.maxPrice));
    }
    for (const firmness of options.filters?.firmness ?? []) {
        params.append("firmness", firmness);
    }
    for (const size of options.filters?.size ?? []) {
        params.append("size", size);
    }
    if (options.page && options.page > 1) {
        params.set("page", String(options.page));
    }
    const query = params.toString();
    return query ? `/catalog/${slug}?${query}` : `/catalog/${slug}`;
}

export { formatPrice } from "@/shared/lib/format";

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
