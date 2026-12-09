import type { Metadata } from "next";

import { AboutPage } from "@/views/about";

export const metadata: Metadata = {
    title: "О компании",
    description:
        "О компании Velsa: собственное производство матрасов, контроль качества, сертификаты и адрес фабрики в станице Отрадной.",
    alternates: { canonical: "/about" },
};

export default function Page() {
    return <AboutPage />;
}
