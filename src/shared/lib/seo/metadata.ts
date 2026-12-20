import type { Metadata } from "next";

import { SITE_NAME } from "@/shared/config";

export type PageMetadataInput = {
    /** Путь страницы, например `/about`. */
    path: string;
    title: NonNullable<Metadata["title"]>;
    description: string;
};

function plainTitle(title: PageMetadataInput["title"]): string | undefined {
    if (typeof title === "string") return title;
    if (typeof title === "object" && title !== null && "absolute" in title) return title.absolute;
    return undefined;
}

/**
 * Общие метаданные индексируемой страницы: canonical и Open Graph с тем же адресом.
 * Заголовок и описание страница задаёт сама.
 */
export function buildPageMetadata({ path, title, description }: PageMetadataInput): Metadata {
    return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: {
            type: "website",
            siteName: SITE_NAME,
            locale: "ru_RU",
            title: plainTitle(title),
            description,
            url: path,
        },
    };
}
