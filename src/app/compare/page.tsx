import type { Metadata } from "next";
import { ComparisonPage } from "@/views/comparison";
const title = "Сравнение товаров";
const description = "Сопоставьте размеры, цены, наличие и характеристики выбранных товаров Velsa.";
export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/compare" },
    openGraph: { type: "website", title, description, url: "/compare" },
    robots: { index: false, follow: true },
};
export default function Compare() {
    return <ComparisonPage />;
}
