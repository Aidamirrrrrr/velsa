import type { Metadata } from "next";

import { CheckoutPage } from "@/views/checkout-page";

export const metadata: Metadata = {
    title: "Оформление заказа",
    description: "Оформление заказа в интернет-магазине Velsa: контакты и состав заказа.",
    alternates: { canonical: "/checkout" },
    robots: { index: false, follow: true },
};

export default function Page() {
    return <CheckoutPage />;
}
