import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPageLayout } from "@/widgets/content-page";
import { Components } from "./Components";

const title = "Компоненты Velsa";
const description = "Примеры состояний, адаптивных панелей и доступного управления интерфейсом.";
export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/component-guide" },
    openGraph: { type: "website", title, description, url: "/component-guide" },
    robots: { index: false, follow: false },
};

export default function Guide() {
    if (process.env.NODE_ENV === "production") notFound();
    return (
        <ContentPageLayout
            heading={title}
            breadcrumbs={[
                { label: "Главная", href: "/" },
                { label: title, href: "/component-guide" },
            ]}
        >
            <Components />
        </ContentPageLayout>
    );
}
