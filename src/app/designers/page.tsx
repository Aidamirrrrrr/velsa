import type { Metadata } from "next";

import { buildPageMetadata } from "@/shared/lib/seo";
import { DesignersPage } from "@/views/designers";

export const metadata: Metadata = buildPageMetadata({
    path: "/designers",
    title: "Дизайнерам",
    description:
        "Матрасы Velsa для проектов дизайнеров: ассортимент фабрики, модели стандартных и нестандартных размеров и контакты для обсуждения сотрудничества.",
});

export default function Page() {
    return <DesignersPage />;
}
