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
    {
        path: "/catalog/mattresses",
        title: "Матрасы",
        description:
            "Пружинные, беспружинные, ортопедические и детские матрасы Velsa стандартных и нестандартных размеров.",
        changeFrequency: "weekly",
        priority: 0.9,
    },
    {
        path: "/catalog/toppers",
        title: "Топперы и матрасы",
        description: "Топперы Velsa из мемори, кокоса и латекса для мягкости и защиты матраса.",
        changeFrequency: "weekly",
        priority: 0.8,
    },
    {
        path: "/catalog/pillows",
        title: "Подушки",
        description: "Ортопедические подушки Velsa для поддержки шеи и головы во сне.",
        changeFrequency: "weekly",
        priority: 0.8,
    },
    {
        path: "/warranty",
        title: "Гарантия",
        description:
            "Гарантия 18 месяцев на матрасы Velsa, правила эксплуатации и ухода, условия гарантийного ремонта.",
        changeFrequency: "yearly",
        priority: 0.5,
    },
    {
        path: "/about",
        title: "О компании",
        description:
            "Фабрика Velsa: производство матрасов, контроль качества, сертификаты, видео о производстве и контакты.",
        changeFrequency: "yearly",
        priority: 0.5,
    },
    {
        path: "/delivery",
        title: "Доставка и оплата",
        description:
            "Как оформить заказ в Velsa, условия самовывоза со склада и правила приёма груза от транспортных компаний.",
        changeFrequency: "yearly",
        priority: 0.5,
    },
    {
        path: "/partners",
        title: "Партнерам",
        description:
            "Оптовое сотрудничество с фабрикой Velsa: ассортимент матрасов, топперов и подушек собственного производства.",
        changeFrequency: "yearly",
        priority: 0.5,
    },
    {
        path: "/designers",
        title: "Дизайнерам",
        description:
            "Ассортимент матрасов Velsa для проектов дизайнеров и контакты для обсуждения сотрудничества.",
        changeFrequency: "yearly",
        priority: 0.5,
    },
];
