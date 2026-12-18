import { CONTACTS_PATH } from "@/shared/config/supportPath";

export type FooterLink = {
    href: string;
    label: string;
};

export type FooterSection = {
    title: string;
    links: FooterLink[];
};

/** Разделы футера в порядке макета. */
export const footerSections: FooterSection[] = [
    {
        title: "О компании",
        links: [
            { href: "/about", label: "О компании" },
            { href: CONTACTS_PATH, label: "Контакты" },
        ],
    },
    {
        title: "Каталог",
        links: [
            { href: "/catalog/mattresses", label: "Матрасы" },
            { href: "/catalog/toppers", label: "Топперы и матрасы" },
            { href: "/catalog/pillows", label: "Подушки" },
        ],
    },
    {
        title: "Покупателям",
        links: [
            { href: "/delivery", label: "Доставка и оплата" },
            { href: "/warranty", label: "Гарантия" },
            { href: "/compare", label: "Сравнение товаров" },
        ],
    },
    {
        title: "Сотрудничество",
        links: [
            { href: "/partners", label: "Партнерам" },
            { href: "/designers", label: "Дизайнерам" },
        ],
    },
];

/** Юридические ссылки нижней строки футера. */
export const legalLinks: FooterLink[] = [
    {
        href: "/privacy",
        label: "Политика конфиденциальности и согласие на обработку персональных данных",
    },
    { href: "/offer", label: "Оферта" },
    { href: "/legal", label: "Документы и реквизиты" },
    { href: "/sitemap.xml", label: "Карта сайта" },
];
