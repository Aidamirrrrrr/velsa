import { Link } from "@/shared/ui";

import styles from "./CatalogCategoryPage.module.css";

type CatalogEmptyStateProps = {
    categoryName: string;
};

/** Пустое состояние категории: объясняет отсутствие товаров и предлагает путь дальше. */
export function CatalogEmptyState({ categoryName }: CatalogEmptyStateProps) {
    return (
        <section className={styles.catalog__empty} aria-labelledby="catalog-empty-title">
            <h2 className={styles.catalog__emptyTitle} id="catalog-empty-title">
                В категории «{categoryName}» пока нет товаров
            </h2>
            <p className={styles.catalog__emptyText}>
                Ассортимент обновляется. Посмотрите матрасы или оставьте заявку — специалист Velsa
                поможет с выбором.
            </p>
            <Link href="/catalog/mattresses" variant="secondary" size="large">
                Смотреть матрасы
            </Link>
        </section>
    );
}
