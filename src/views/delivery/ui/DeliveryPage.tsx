import { ContentPage } from "@/widgets/content-page";

import { deliverySections } from "../config/content";

/** Страница «Доставка и оплата» на шаблоне текстовых страниц. */
export function DeliveryPage() {
    return <ContentPage title="Доставка и оплата" path="/delivery" sections={deliverySections} />;
}
