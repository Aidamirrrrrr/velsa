import { ContentPage } from "@/widgets/content-page";

import { warrantySections } from "../config/content";

/** Страница «Гарантия» на шаблоне текстовых страниц. */
export function WarrantyPage() {
    return <ContentPage title="Гарантия" path="/warranty" sections={warrantySections} />;
}
