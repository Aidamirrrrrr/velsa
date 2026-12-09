import type { Metadata } from "next";
import { connection } from "next/server";

import { CartPage, getRecommendedProducts } from "@/views/cart-page";

const title = "Корзина — Velsa";
const description =
    "Корзина интернет-магазина Velsa: проверьте состав заказа, количество и итоговую сумму перед оформлением.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/cart" },
    robots: { index: false, follow: true },
    openGraph: {
        type: "website",
        title,
        description,
        url: "/cart",
    },
};

/** Корзина: рекомендации читаются на сервере, состав приходит из localStorage. */
export default async function CartRoute() {
    await connection();
    const recommended = await getRecommendedProducts();

    return <CartPage recommended={recommended} />;
}
