import styles from "./CatalogCategoryPage.module.css";

type CategoryTabsProps = {
    tabs: { href: string; label: string; current: boolean }[];
};

/** Табы подкатегорий: ссылки на соседние категории и «Все» для корневой. */
export function CategoryTabs({ tabs }: CategoryTabsProps) {
    return (
        <nav aria-label="Подкатегории" className={styles.catalog__tabs}>
            <ul className={styles.catalog__tabsList}>
                {tabs.map((tab) => (
                    <li key={tab.href}>
                        <a
                            className={styles.catalog__tab}
                            href={tab.href}
                            aria-current={tab.current ? "page" : undefined}
                        >
                            {tab.label}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
