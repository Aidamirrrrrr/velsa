import { Breadcrumbs, PaginationLinks } from "@/shared/ui";

import type { CatalogPageData } from "../api/catalog";
import { getCatalogSeo } from "../config/seo";
import { buildCatalogHref, hasActiveCatalogFilters } from "../lib/catalog";
import { buildCatalogJsonLd } from "../lib/jsonLd";
import { CatalogEmptyState } from "./CatalogEmptyState";
import { CatalogFilters } from "./CatalogFilters";
import { CatalogToolbar } from "./CatalogToolbar";
import { CategoryTabs } from "./CategoryTabs";
import { ConsultationSection } from "./ConsultationSection";
import { JsonLd } from "./JsonLd";
import { ProductGrid } from "./ProductGrid";
import { SeoText } from "./SeoText";
import styles from "./CatalogCategoryPage.module.css";

type CatalogCategoryPageProps = {
    data: CatalogPageData;
};

/**
 * Страница категории каталога: заголовок, товары, SEO-блок и консультация.
 * Структура повторяет макет: заголовок с табами и сортировкой, сетка товаров,
 * пагинация над SEO-текстом, призыв к действию и форма обратного звонка.
 */
export function CatalogCategoryPage({ data }: CatalogCategoryPageProps) {
    const seo = getCatalogSeo(data.rootSlug);

    return (
        <div className={styles.catalog}>
            <div className={styles.catalog__container}>
                <Breadcrumbs className={styles.catalog__breadcrumbs} items={data.breadcrumbs} />

                <div className={styles.catalog__content}>
                    <div className={styles.catalog__products}>
                        <header className={styles.catalog__header}>
                            <div className={styles.catalog__titleGroup}>
                                <h1 className={styles.catalog__title}>{data.category.name}</h1>
                                {data.category.description && (
                                    <p className={styles.catalog__description}>
                                        {data.category.description}
                                    </p>
                                )}
                            </div>

                            <div className={styles.catalog__controls}>
                                <CategoryTabs tabs={data.tabs} />
                                <CatalogToolbar
                                    filters={data.filters}
                                    slug={data.category.slug}
                                    sort={data.sort}
                                    total={data.total}
                                />
                            </div>
                        </header>

                        <div className={styles.catalog__listing}>
                            <CatalogFilters
                                facets={data.facets}
                                filters={data.filters}
                                slug={data.category.slug}
                                sort={data.sort}
                            />
                            <div className={styles.catalog__results}>
                                {data.products.length > 0 ? (
                                    <ProductGrid products={data.products} />
                                ) : (
                                    <CatalogEmptyState
                                        categoryName={data.category.name}
                                        filtered={hasActiveCatalogFilters(data.filters)}
                                        resetHref={buildCatalogHref(data.category.slug, {
                                            sort: data.sort,
                                        })}
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    <div className={styles.catalog__seoSection}>
                        {data.products.length > 0 && (
                            <div className={styles.catalog__pagination}>
                                <PaginationLinks
                                    page={data.page}
                                    pageCount={data.pageCount}
                                    getHref={(page) =>
                                        buildCatalogHref(data.category.slug, {
                                            sort: data.sort,
                                            filters: data.filters,
                                            page,
                                        })
                                    }
                                />
                            </div>
                        )}

                        <SeoText content={seo} />
                    </div>

                    <ConsultationSection />
                </div>
            </div>

            <JsonLd data={buildCatalogJsonLd(data)} />
        </div>
    );
}
