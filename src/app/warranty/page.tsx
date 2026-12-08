import type { Metadata } from "next";

import { WarrantyPage } from "@/views/warranty";

export const metadata: Metadata = {
    title: "Гарантия",
    description:
        "Гарантия на матрасы Velsa 18 месяцев: правила эксплуатации и ухода, что не входит в гарантию и как обратиться за гарантийным ремонтом.",
    alternates: { canonical: "/warranty" },
};

export default function Page() {
    return <WarrantyPage />;
}
