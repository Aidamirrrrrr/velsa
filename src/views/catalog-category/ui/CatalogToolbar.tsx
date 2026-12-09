import { Icon } from "@/shared/ui";

import { getSortLabel, SORT_OPTIONS, type CatalogSort } from "../config/catalog";
import { buildCatalogHref, pluralizeProducts, type CatalogFilters } from "../lib/catalog";
import styles from "./CatalogCategoryPage.module.css";

type CatalogToolbarProps = {
    slug: string;
    sort: CatalogSort;
    filters: CatalogFilters;
    total: number;
};

/**
 * Панель над сеткой товаров: количество и сортировка.
 * Сортировка оформлена ссылками внутри `details`, поэтому работает без JavaScript
 * и сохраняет состояние в адресе страницы.
 */
export function CatalogToolbar({ slug, sort, total, filters }: CatalogToolbarProps) {
    return (
        <div className={styles.catalog__toolbar}>
            <p className={styles.catalog__count}>{pluralizeProducts(total)}</p>
            <details className={styles.catalog__sort}>
                <summary className={styles.catalog__sortButton}>
                    <Icon name="arrow-up-down-3" size={16} />
                    <span>{getSortLabel(sort)}</span>
                    <Icon
                        className={styles.catalog__sortChevron}
                        name="arrow-chevron-down"
                        size={16}
                    />
                </summary>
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
            </details>
        </div>
    );
}
