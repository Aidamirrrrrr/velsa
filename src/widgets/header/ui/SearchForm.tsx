import { Icon } from "@/shared/ui";

import styles from "./header.module.css";

/** Форма поиска по сайту. Результаты появятся в задаче #43. */
export function SearchForm({ id = "site-search" }: { id?: string }) {
    return (
        <form className={styles.header__search} role="search" action="/search" method="get">
            <label className="u-visually-hidden" htmlFor={id}>
                Поиск по сайту
            </label>
            <input
                id={id}
                className={styles["header__search-input"]}
                type="search"
                name="q"
                placeholder="Поиск по сайту"
                autoComplete="off"
            />
            <button className={styles["header__search-button"]} type="submit" aria-label="Найти">
                <Icon name="action-search" loading="eager" />
            </button>
        </form>
    );
}
