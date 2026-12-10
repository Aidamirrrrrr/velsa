import type { Metadata } from "next";

import { DeliveryPage } from "@/views/delivery";

export const metadata: Metadata = {
    title: "Доставка и оплата",
    description:
        "Как оформить заказ в интернет-магазине Velsa, условия самовывоза со склада и правила приёма груза при доставке транспортной компанией.",
    alternates: { canonical: "/delivery" },
};

export default function Page() {
    return <DeliveryPage />;
}
