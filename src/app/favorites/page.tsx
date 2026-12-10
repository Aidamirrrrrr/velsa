import type { Metadata } from "next";

import { FavoritesPage } from "@/views/favorites";

const title = "Избранное — Velsa";
const description =
    "Сохранённые товары Velsa: просматривайте избранные матрасы, выбирайте размеры и добавляйте их в корзину.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/favorites" },
    robots: { index: false, follow: true },
    openGraph: {
        type: "website",
        title,
        description,
        url: "/favorites",
    },
};

/** Серверный маршрут персонального списка, данные которого восстанавливаются в браузере. */
export default function FavoritesRoute() {
    return <FavoritesPage />;
}
