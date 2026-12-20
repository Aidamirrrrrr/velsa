import { buildPageMetadata } from "@/shared/lib/seo";
import { AboutPage } from "@/views/about";

export const metadata = buildPageMetadata({
    path: "/about",
    title: "О компании",
    description:
        "О компании Velsa: собственное производство матрасов, контроль качества, сертификаты и адрес фабрики в станице Отрадной.",
});

export default function Page() {
    return <AboutPage />;
}
