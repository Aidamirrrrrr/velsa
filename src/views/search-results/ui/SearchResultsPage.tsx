import { ProductCard, type ProductCardProduct } from "@/entities/product";
import { SearchForm } from "@/widgets/header";

import styles from "./SearchResultsPage.module.css";

type SearchResultsPageProps = {
    query: string | null;
    products: ProductCardProduct[];
};

/** Серверно сформированное представление поисковой выдачи. */
export function SearchResultsPage({ query, products }: SearchResultsPageProps) {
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
                        <p className={styles["search-results__count"]}>
                            Найдено товаров: {products.length}
                        </p>
                        {products.length > 0 ? (
                            <ul
                                className={styles["search-results__grid"]}
                                aria-label="Найденные товары"
                            >
                                {products.map((product, index) => (
                                    <li className={styles["search-results__item"]} key={product.id}>
                                        <ProductCard
                                            product={product}
                                            headingLevel={2}
                                            isFavorite={false}
                                            showActions={false}
                                            priority={index === 0}
                                        />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className={styles["search-results__empty"]} role="status">
                                По запросу «{query}» товары не найдены.
                            </p>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
