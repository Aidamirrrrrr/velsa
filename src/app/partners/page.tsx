import type { Metadata } from "next";

import { PartnersPage } from "@/views/partners";

export const metadata: Metadata = {
    title: "Партнерам",
    description:
        "Оптовое сотрудничество с фабрикой Velsa: матрасы, топперы и подушки собственного производства стандартных и нестандартных размеров.",
    alternates: { canonical: "/partners" },
};

export default function Page() {
    return <PartnersPage />;
}
