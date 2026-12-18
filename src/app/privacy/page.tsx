import type { Metadata } from "next";
import { LegalPage } from "@/views/legal";

export const metadata: Metadata = {
    title: "Политика конфиденциальности",
    description:
        "Политика обработки персональных данных магазина Velsa и статус публикации документа.",
    openGraph: {
        type: "website",
        title: "Политика конфиденциальности",
        description:
            "Политика обработки персональных данных магазина Velsa и статус публикации документа.",
        url: "/privacy",
    },
    alternates: { canonical: "/privacy" },
    robots: { index: false, follow: true },
};
export default function Page() {
    return <LegalPage kind="privacy" />;
}
