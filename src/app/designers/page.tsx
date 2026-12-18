import type { Metadata } from "next";

import { DesignersPage } from "@/views/designers";

export const metadata: Metadata = {
    title: "Дизайнерам",
    description:
        "Матрасы Velsa для проектов дизайнеров: ассортимент фабрики, модели стандартных и нестандартных размеров и контакты для обсуждения сотрудничества.",
    alternates: { canonical: "/designers" },
};

export default function Page() {
    return <DesignersPage />;
}
