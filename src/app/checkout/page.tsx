import type { Metadata } from "next";

import {sessionDigest} from "@/shared/api/customerSession";
import {prisma} from "@/shared/api/prisma";
import {checkoutOptions} from "@/features/checkout/api/preferences";
import { CheckoutPage } from "@/views/checkout-page";

export const metadata: Metadata = {
    title: "Оформление заказа",
    description: "Оформление заказа в интернет-магазине Velsa: контакты и состав заказа.",
    alternates: { canonical: "/checkout" },
    robots: { index: false, follow: true },
};

export default async function Page() {
    return <CheckoutPage options={await checkoutOptions(prisma,await sessionDigest())} />;
}
