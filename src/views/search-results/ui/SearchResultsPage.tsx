import NextLink from "next/link";
import { Button, Select, TextField } from "@/shared/ui";
import { searchFilters, searchDisplay, searchStocks, searchSorts } from "@/features/product-search";
import { ProductDiscovery } from "@/widgets/product-discovery";
import type { ProductCardProduct } from "@/entities/product";
import { SearchForm } from "@/widgets/header";

import styles from "./SearchResultsPage.module.css";

type SearchResultsPageProps = {
    query: string | null;
    filters?: ReturnType<typeof searchFilters>;
    products: ProductCardProduct[];
};

/** Серверно сформированное представление поисковой выдачи. */
export function SearchResultsPage({
    query,
    products: all,
    filters = searchFilters({}),
}: SearchResultsPageProps) {
    const products = searchDisplay(all, filters);
    const toOptions = (obj: Record<string, string>) =>
        Object.entries(obj).map(([value, label]) => ({ value, label }));
    return (
        <div className={styles["search-results"]}>
            <div className={styles["search-results__container"]}>
                <header className={styles["search-results__header"]}>
                    <h1 className={styles["search-results__title"]}>Результаты поиска</h1>
                    <SearchForm id="search-results-query" initialValue={query ?? ""} />
                </header>

                {query === null ? (
                    <p className={styles["search-results__empty"]} role="status">
                        Введите запрос для поиска товаров.
                    </p>
                ) : (
                    <>
                        {all.length > 0 && (
                            <form
                                className={styles["search-results__filters"]}
                                action="/search"
                                method="get"
                                aria-label="Фильтры поиска"
                            >
                                <input type="hidden" name="q" value={query} />
                                <Select
                                    name="stock"
                                    label="Наличие"
                                    options={toOptions(searchStocks)}
                                    defaultValue={filters.stock}
                                />
                                <TextField
                                    name="limit"
                                    type="number"
                                    label="Цена до, ₽"
                                    min={1}
                                    max={999999999}
                                    inputMode="numeric"
                                    defaultValue={filters.limit ?? ""}
                                />
                                <Select
                                    name="sort"
                                    label="Сортировка"
                                    options={toOptions(searchSorts)}
                                    defaultValue={filters.sort}
                                />
                                <Button type="submit" variant="secondary">
                                    Применить
                                </Button>
                                <NextLink href={"/search?q=" + encodeURIComponent(query)}>
                                    Сбросить
                                </NextLink>
                            </form>
                        )}
                        <p className={styles["search-results__count"]}>
                            Найдено товаров: {products.length}
                        </p>
                        {products.length > 0 ? (
                            <ProductDiscovery
                                hideInactiveActions
                                listLabel="Найденные товары"
                                products={products.map((product) => ({
                                    ...product,
                                    slug: product.href.replace(/^\/product\//, ""),
                                    priceBySize: Object.fromEntries(
                                        product.sizes.map((size) => [size.value, size.price]),
                                    ),
                                }))}
                            />
                        ) : (
                            <p className={styles["search-results__empty"]} role="status">
                                {all.length ? (
                                    "С выбранными фильтрами товары не найдены."
                                ) : (
                                    <>По запросу «{query}» товары не найдены.</>
                                )}
                            </p>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
