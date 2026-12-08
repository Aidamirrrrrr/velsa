/** Индексируемая страница: попадает в sitemap.xml и llms.txt. */
export type IndexablePage = {
    /** Путь от корня сайта, начинается с `/`. */
    path: string;
    /** Название страницы для llms.txt. */
    title: string;
    /** Одно предложение о содержимом страницы для llms.txt. */
    description: string;
    changeFrequency: "daily" | "weekly" | "monthly" | "yearly";
    /** Относительный приоритет для sitemap, от 0 до 1. */
    priority: number;
};

/**
 * Реестр страниц, которые существуют и должны индексироваться.
 *
 * Важно: страницу добавляют сюда в той же задаче, в которой она появляется.
 * Ссылки на несуществующие страницы в sitemap и llms.txt вредят индексации.
 */
export const INDEXABLE_PAGES: readonly IndexablePage[] = [
    {
        path: "/",
        title: "Главная",
        description: "Каталог матрасов, топперов и подушек Velsa, хиты продаж и новинки.",
        changeFrequency: "weekly",
        priority: 1,
    },
];
