import { buildPageMetadata } from "@/shared/lib/seo";
import { WarrantyPage } from "@/views/warranty";

export const metadata = buildPageMetadata({
    path: "/warranty",
    title: "Гарантия",
    description:
        "Гарантия на матрасы Velsa 18 месяцев: правила эксплуатации и ухода, что не входит в гарантию и как обратиться за гарантийным ремонтом.",
});

export default function Page() {
    return <WarrantyPage />;
}
