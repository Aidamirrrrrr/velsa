import { Link } from "@/shared/ui";

import styles from "./CatalogCategoryPage.module.css";

type CatalogEmptyStateProps = {
    categoryName: string;
    filtered?: boolean;
    resetHref?: string;
};

/** Пустое состояние категории: объясняет отсутствие товаров и предлагает путь дальше. */
export function CatalogEmptyState({
    categoryName,
    filtered = false,
    resetHref,
}: CatalogEmptyStateProps) {
    return (
        <section className={styles.catalog__empty} aria-labelledby="catalog-empty-title">
            <h2 className={styles.catalog__emptyTitle} id="catalog-empty-title">
                {filtered
                    ? "По выбранным фильтрам товары не найдены"
                    : `В категории «${categoryName}» пока нет товаров`}
            </h2>
            <p className={styles.catalog__emptyText}>
                {filtered
                    ? "Измените параметры фильтров или сбросьте их, чтобы посмотреть весь ассортимент."
                    : "Ассортимент обновляется. Посмотрите матрасы или оставьте заявку — специалист Velsa поможет с выбором."}
            </p>
            {filtered && resetHref ? (
                <Link href={resetHref} variant="secondary" size="large">
                    Сбросить фильтры
                </Link>
            ) : (
                <Link href="/catalog/mattresses" variant="secondary" size="large">
                    Смотреть матрасы
                </Link>
            )}
        </section>
    );
}
