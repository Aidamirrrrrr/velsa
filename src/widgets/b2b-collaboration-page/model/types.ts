import type { IconName } from "@/shared/ui";

/** Преимущество в сетке «Преимущества работы с нами». */
export type B2bAdvantage = {
    icon: IconName;
    title: string;
    text: string;
};

/** Карточка категории товаров со ссылкой на каталог. */
export type B2bCategory = {
    href: string;
    title: string;
    image: string;
};

/** Этап сотрудничества. */
export type B2bStep = {
    icon: IconName;
    title: string;
    text: string;
};

/** Содержимое B2B-страницы; различия страниц задаются только данными. */
export type B2bPageContent = {
    path: "/partners" | "/designers";
    breadcrumb: string;
    /** Единственный `h1` страницы. */
    heading: string;
    lead: readonly string[];
    /** Дополнительный абзац первого экрана (только у страницы оптовых клиентов). */
    intro?: string;
    ctaLabel: string;
    /** Форма идёт сразу после первого экрана (макет «Дизайнерам») или завершает страницу. */
    formPlacement: "after-hero" | "last";
    advantages: readonly B2bAdvantage[];
    categories?: readonly B2bCategory[];
    steps?: readonly B2bStep[];
    /** Блок «Связаться с нами» с описанием сотрудничества. */
    contactSection?: {
        intro: string;
        paragraphs: readonly string[];
    };
};
