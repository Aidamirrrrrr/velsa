import { Icon } from "@/shared/ui";

import styles from "./header.module.css";

type SearchFormProps = {
    id?: string;
    initialValue?: string;
};

/** Форма поиска по сайту. */
export function SearchForm({ id = "site-search", initialValue = "" }: SearchFormProps) {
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
                defaultValue={initialValue}
                autoComplete="off"
            />
            <button className={styles["header__search-button"]} type="submit" aria-label="Найти">
                <Icon name="action-search" />
            </button>
        </form>
    );
}
