import { buildPageMetadata } from "@/shared/lib/seo";
import { DeliveryPage } from "@/views/delivery";

export const metadata = buildPageMetadata({
    path: "/delivery",
    title: "Доставка и оплата",
    description:
        "Как оформить заказ в интернет-магазине Velsa, условия самовывоза со склада и правила приёма груза при доставке транспортной компанией.",
});

export default function Page() {
    return <DeliveryPage />;
}
