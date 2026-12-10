import { Icon } from "@/shared/ui";
import { SearchSuggestions } from "@/features/search-suggestions";

import styles from "./header.module.css";

type SearchFormProps = {
    id?: string;
    initialValue?: string;
};

/** Форма поиска по сайту. */
export function SearchForm({ id = "site-search", initialValue = "" }: SearchFormProps) {
    return (
        <form className={styles.header__search} role="search" action="/search" method="get">
            <SearchSuggestions
                id={id}
                inputClassName={styles["header__search-input"]}
                initialValue={initialValue}
            />
            <button className={styles["header__search-button"]} type="submit" aria-label="Найти">
                <Icon name="action-search" />
            </button>
        </form>
    );
}
