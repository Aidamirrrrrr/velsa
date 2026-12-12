import { Icon } from "@/shared/ui";

import type { CatalogSort } from "../config/catalog";
import {
    buildCatalogHref,
    hasActiveCatalogFilters,
    type CatalogFilters as CatalogFilterState,
} from "../lib/catalog";
import styles from "./CatalogCategoryPage.module.css";

type CatalogFiltersProps = {
    slug: string;
    sort: CatalogSort;
    filters: CatalogFilterState;
    facets: { firmness: string[]; size: string[] };
};

/** Форма фильтров каталога, работающая через GET без клиентского состояния. */
export function CatalogFilters({ slug, sort, filters, facets }: CatalogFiltersProps) {
    return (
        <details
            className={styles.catalog__filters}
            name="catalog-controls"
            open={hasActiveCatalogFilters(filters)}
        >
            <summary className={styles.catalog__filtersSummary}>
                <Icon name="action-sliders" size={16} />
                <span className={styles["catalog__control-label"]}>Все фильтры</span>
            </summary>
            <form
                action={`/catalog/${slug}`}
                aria-label="Фильтры каталога"
                className={styles.catalog__filtersForm}
                method="get"
            >
                <input type="hidden" name="sort" value={sort} />

                <fieldset className={styles.catalog__filterGroup}>
                    <legend className={styles.catalog__filterLegend}>Цена, ₽</legend>
                    <div className={styles.catalog__priceFields}>
                        <label className={styles.catalog__priceField}>
                            <span>Минимальная цена</span>
                            <input
                                aria-describedby="catalog-price-help"
                                autoComplete="off"
                                inputMode="numeric"
                                max="1000000000"
                                min="0"
                                name="minPrice"
                                type="number"
                                defaultValue={filters.minPrice ?? ""}
                            />
                        </label>
                        <label className={styles.catalog__priceField}>
                            <span>Максимальная цена</span>
                            <input
                                aria-describedby="catalog-price-help"
                                autoComplete="off"
                                inputMode="numeric"
                                max="1000000000"
                                min="0"
                                name="maxPrice"
                                type="number"
                                defaultValue={filters.maxPrice ?? ""}
                            />
                        </label>
                    </div>
                    <p className={styles["catalog__price-help"]} id="catalog-price-help">
                        Введите целую цену от 0 до 1 000 000 000 ₽.
                    </p>
                </fieldset>

                <fieldset className={styles.catalog__filterGroup}>
                    <legend className={styles.catalog__filterLegend}>Жёсткость</legend>
                    <div className={styles.catalog__filterOptions}>
                        {facets.firmness.map((firmness, index) => (
                            <label className={styles.catalog__filterOption} key={firmness}>
                                <input
                                    defaultChecked={filters.firmness.includes(firmness)}
                                    id={`firmness-${index}`}
                                    name="firmness"
                                    type="checkbox"
                                    value={firmness}
                                />
                                <span>{firmness}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <fieldset className={styles.catalog__filterGroup}>
                    <legend className={styles.catalog__filterLegend}>Размер</legend>
                    <div className={styles.catalog__filterOptions}>
                        {facets.size.map((size, index) => (
                            <label className={styles.catalog__filterOption} key={size}>
                                <input
                                    defaultChecked={filters.size.includes(size)}
                                    id={`size-${index}`}
                                    name="size"
                                    type="checkbox"
                                    value={size}
                                />
                                <span>{size}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div className={styles.catalog__filterActions}>
                    <button className={styles.catalog__filterSubmit} type="submit">
                        Применить фильтры
                    </button>
                    {hasActiveCatalogFilters(filters) && (
                        <a
                            className={styles.catalog__filterReset}
                            href={buildCatalogHref(slug, { sort })}
                        >
                            Сбросить фильтры
                        </a>
                    )}
                </div>
            </form>
        </details>
    );
}
