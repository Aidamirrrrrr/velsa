"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import styles from "./search-suggestions.module.css";

type Suggestion = { id: string; href: string; name: string };
// Редакторская подборка по действующим разделам каталога, не счётчики запросов.
const popular: Suggestion[] = [
    "Пружинные",
    "Беспружинные",
    "Ортопедические",
    "Детские",
    "Топперы",
].map((name, index) => ({
    id: "category-" + index,
    name,
    href: "/search?q=" + encodeURIComponent(name),
}));
type SuggestionResponse = { suggestions?: Suggestion[] };

type SearchSuggestionsProps = {
    id: string;
    initialValue?: string;
    inputClassName?: string;
    onNavigate?: (href: string) => void;
};

/** Интерактивные подсказки внутри обычной GET-формы поиска. */
export function SearchSuggestions({
    id,
    initialValue = "",
    inputClassName,
    onNavigate,
}: SearchSuggestionsProps) {
    const listboxId = `${id}-listbox`;
    const [value, setValue] = useState(initialValue);
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [isLoading, setIsLoading] = useState(false);
    const generation = useRef(0);
    const dismissed = useRef(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const query = Array.from(value.trim()).slice(0, 100).join("");
        const currentGeneration = generation.current;
        if (!currentGeneration) return;

        if (Array.from(query).length < 2) {
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            if (dismissed.current) return;
            setIsLoading(true);
            setIsOpen(true);
            try {
                const response = await fetch(
                    `/api/search-suggestions?q=${encodeURIComponent(query)}`,
                    { signal: controller.signal },
                );
                if (!response.ok) {
                    throw new Error("Search suggestions request failed");
                }
                const data = (await response.json()) as SuggestionResponse;
                if (dismissed.current || generation.current !== currentGeneration) {
                    return;
                }
                const results = Array.isArray(data.suggestions) ? data.suggestions.slice(0, 5) : [];
                setSuggestions(results);
                setIsOpen(true);
            } catch {
                if (
                    !dismissed.current &&
                    !controller.signal.aborted &&
                    generation.current === currentGeneration
                ) {
                    setFailed(true);
                    setSuggestions([]);
                    setIsOpen(true);
                }
            } finally {
                if (generation.current === currentGeneration) {
                    setIsLoading(false);
                }
            }
        }, 150);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [value]);

    function collapse() {
        dismissed.current = true;
        setIsOpen(false);
        setActiveIndex(-1);
    }
    function navigate(href: string) {
        setIsOpen(false);
        if (onNavigate) {
            onNavigate(href);
            return;
        }
        window.location.assign(href);
    }

    function handleChange(nextValue: string) {
        generation.current += 1;
        setValue(nextValue);
        dismissed.current = false;
        setFailed(false);
        setSuggestions(nextValue.trim() ? [] : popular);
        setIsOpen(!nextValue.trim());
        setActiveIndex(-1);
        setIsLoading(false);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "ArrowDown" && suggestions.length > 0) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) => (index + 1) % suggestions.length);
        } else if (event.key === "ArrowUp" && suggestions.length > 0) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
        } else if (event.key === "Escape") {
            collapse();
        } else if (event.key === "Enter" && isOpen && activeIndex >= 0) {
            event.preventDefault();
            if (suggestions[activeIndex]) navigate(suggestions[activeIndex].href);
        }
    }

    const listboxOpen = isOpen && suggestions.length > 0;
    const activeOptionId =
        listboxOpen && activeIndex >= 0
            ? `${id}-option-${encodeURIComponent(suggestions[activeIndex]?.id ?? "")}`
            : undefined;

    return (
        <div className={styles["search-suggestions"]}>
            <label className="u-visually-hidden" htmlFor={id}>
                Поиск по сайту
            </label>
            <input
                id={id}
                className={inputClassName}
                type="search"
                name="q"
                placeholder="Поиск по сайту"
                autoComplete="off"
                value={value}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={listboxOpen}
                aria-controls={listboxOpen ? listboxId : undefined}
                aria-activedescendant={activeOptionId}
                onFocus={() => {
                    dismissed.current = false;
                    if (!value.trim()) {
                        setSuggestions(popular);
                        setIsOpen(true);
                    } else if (suggestions.length) setIsOpen(true);
                }}
                onBlur={collapse}
                onChange={(event) => handleChange(event.currentTarget.value)}
                onKeyDown={handleKeyDown}
            />
            {isOpen && (
                <div className={styles["search-suggestions__popup"]}>
                    {!value.trim() && (
                        <p className={styles["search-suggestions__status"]}>Популярные запросы</p>
                    )}
                    {listboxOpen ? (
                        <ul
                            id={listboxId}
                            className={styles["search-suggestions__list"]}
                            role="listbox"
                        >
                            {suggestions.map((suggestion, index) => {
                                const optionId = `${id}-option-${encodeURIComponent(suggestion.id)}`;
                                return (
                                    <li key={suggestion.id} role="presentation">
                                        <button
                                            id={optionId}
                                            className={styles["search-suggestions__option"]}
                                            type="button"
                                            role="option"
                                            tabIndex={-1}
                                            aria-selected={activeIndex === index}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => navigate(suggestion.href)}
                                        >
                                            {suggestion.name}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className={styles["search-suggestions__status"]} role="status">
                            {isLoading
                                ? "Ищем товары…"
                                : failed
                                  ? "Подсказки недоступны. Нажмите Enter для поиска."
                                  : "Подсказки не найдены"}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
