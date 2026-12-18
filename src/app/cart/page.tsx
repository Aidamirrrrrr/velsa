import type { Metadata } from "next";
import { connection } from "next/server";

import { savedStatus, SavedCartPanel } from "@/features/saved-cart";
import { sessionDigest } from "@/shared/api/customerSession";
import { prisma } from "@/shared/api/prisma";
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
    const [recommended, snapshot] = await Promise.all([
        getRecommendedProducts(),
        sessionDigest().then((hash) => savedStatus(prisma, hash)),
    ]);

    return (
        <CartPage
            recommended={recommended}
            saved={<SavedCartPanel key={snapshot?.tag ?? "guest"} initial={snapshot} />}
        />
    );
}
