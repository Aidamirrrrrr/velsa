import type { Metadata } from "next";

import { buildPageMetadata } from "@/shared/lib/seo";
import { PartnersPage } from "@/views/partners";

export const metadata: Metadata = buildPageMetadata({
    path: "/partners",
    title: "Партнерам",
    description:
        "Оптовое сотрудничество с фабрикой Velsa: матрасы, топперы и подушки собственного производства стандартных и нестандартных размеров.",
});

export default function Page() {
    return <PartnersPage />;
}
