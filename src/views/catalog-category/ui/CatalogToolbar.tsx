import { Icon } from "@/shared/ui";

import { getSortLabel, SORT_OPTIONS, type CatalogSort } from "../config/catalog";
import {
    buildCatalogHref,
    pluralizeProducts,
    type CatalogFilters as FilterState,
} from "../lib/catalog";
import { CatalogFilters } from "./CatalogFilters";
import styles from "./CatalogCategoryPage.module.css";

type CatalogToolbarProps = {
    slug: string;
    sort: CatalogSort;
    filters: FilterState;
    facets: { firmness: string[]; size: string[] };
    total: number;
};

/**
 * Панель над сеткой товаров: сортировка, фильтры и количество.
 * Сортировка оформлена ссылками внутри `details`, поэтому работает без JavaScript
 * и сохраняет состояние в адресе страницы.
 */
export function CatalogToolbar({ slug, sort, total, filters, facets }: CatalogToolbarProps) {
    return (
        <div className={styles.catalog__toolbar}>
            <details name="catalog-controls">
                <summary className={styles.catalog__sortButton}>
                    <Icon name="arrow-up-down" size={16} />
                    <span className={styles["catalog__control-label"]}>{getSortLabel(sort)}</span>
                </summary>
                <div className={styles["catalog__sort-options"]}>
                    <ul className={styles.catalog__sortList}>
                        {SORT_OPTIONS.map((option) => (
                            <li key={option.value}>
                                <a
                                    className={styles.catalog__sortLink}
                                    href={buildCatalogHref(slug, { sort: option.value, filters })}
                                    aria-current={option.value === sort ? "true" : undefined}
                                >
                                    {option.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </details>
            <CatalogFilters facets={facets} filters={filters} slug={slug} sort={sort} />
            <p className={styles.catalog__count}>{pluralizeProducts(total)}</p>
        </div>
    );
}
