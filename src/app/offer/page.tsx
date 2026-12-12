import type { Metadata } from "next";
import { LegalPage } from "@/views/legal";

export const metadata: Metadata = {
    title: "Публичная оферта",
    description: "Статус публикации и согласованные условия покупки в магазине Velsa.",
    openGraph: {
        type: "website",
        title: "Публичная оферта",
        description: "Статус публикации и согласованные условия покупки в магазине Velsa.",
        url: "/offer",
    },
    alternates: { canonical: "/offer" },
    robots: { index: false, follow: true },
};
export default function Page() {
    return <LegalPage kind="offer" />;
}
