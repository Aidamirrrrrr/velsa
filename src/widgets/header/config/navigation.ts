import { CONTACTS_PATH } from "@/shared/config/supportPath";

/** Ссылка навигации оболочки. */
export type ShellLink = {
    href: string;
    label: string;
    /** Показывает шеврон вложенного меню. */
    expandable?: boolean;
};

/** Ссылки верхней информационной полосы. */
export const topLinks: ShellLink[] = [
    { href: "/about", label: "О компании" },
    { href: "/delivery", label: "Доставка и оплата" },
    { href: "/partners", label: "Партнерам", expandable: true },
    { href: CONTACTS_PATH, label: "Контакты" },
];

/** Категории меню каталога. */
export const catalogCategories: ShellLink[] = [
    { href: "/catalog/mattresses", label: "Матрасы" },
    { href: "/catalog/toppers", label: "Топперы и матрасы" },
    { href: "/catalog/pillows", label: "Подушки" },
];

/** Второстепенные ссылки мобильного меню. */
export const mobileSecondaryLinks: ShellLink[] = [
    { href: "/about", label: "О компании" },
    { href: "/delivery", label: "Доставка и оплата" },
    { href: "/partners", label: "Партнерам" },
    { href: CONTACTS_PATH, label: "Контакты" },
    { href: "/warranty", label: "Гарантия" },
];
