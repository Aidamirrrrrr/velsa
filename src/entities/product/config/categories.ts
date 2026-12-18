/** Категория каталога на главной. */
export type HomeCategory = {
    href: string;
    title: string;
    image: { src: string; width: number; height: number; alt: string };
};

/** Категории каталога (`1761:95502`). */
export const categories: readonly HomeCategory[] = [
    {
        href: "/catalog/mattresses",
        title: "Матрасы",
        image: {
            src: "/images/home/category-mattresses.webp",
            width: 570,
            height: 380,
            alt: "Ортопедический матрас",
        },
    },
    {
        href: "/catalog/toppers",
        title: "Топперы и чехлы",
        image: {
            src: "/images/home/category-toppers.webp",
            width: 570,
            height: 380,
            alt: "Топпер и чехол для матраса",
        },
    },
    {
        href: "/catalog/pillows",
        title: "Подушки",
        image: {
            src: "/images/home/category-pillows.webp",
            width: 570,
            height: 380,
            alt: "Анатомическая подушка",
        },
    },
];
