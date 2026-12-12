import type { ReactNode } from "react";

import { Breadcrumbs } from "@/shared/ui";

import { buildBreadcrumbJsonLd, serializeJsonLd, type BreadcrumbLink } from "../lib/jsonLd";

import styles from "./contentPage.module.css";

export type ContentPageLayoutProps = {
    /** Крошки страницы; последний пункт считается текущей страницей. */
    breadcrumbs: readonly BreadcrumbLink[];
    /** Заголовок `h1`. Может отличаться от названия в крошках. */
    heading: string;
    /** `hero` включает крупный заголовок сюжетной страницы вместо обычного. */
    headingSize?: "page" | "hero";
    /** Центрирует заголовок (страницы с первым экраном, например B2B). */
    centered?: boolean;
    children: ReactNode;
};

/**
 * Общая оболочка текстовой страницы: хлебные крошки с JSON-LD, единственный
 * `h1` и серверный контент. Страницы с собственной разметкой используют её
 * напрямую, обычные разделы добавляет `ContentPage`.
 */
export function ContentPageLayout({
    breadcrumbs,
    heading,
    headingSize = "page",
    centered = false,
    children,
}: ContentPageLayoutProps) {
    const titleClassName = [
        styles["content-page__title"],
        headingSize === "hero" ? styles["content-page__title--hero"] : null,
        centered ? styles["content-page__title--centered"] : null,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={styles["content-page"]}>
            <div className={styles["content-page__container"]}>
                <Breadcrumbs items={[...breadcrumbs]} />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: serializeJsonLd(buildBreadcrumbJsonLd(breadcrumbs)),
                    }}
                />
                <h1 className={titleClassName}>{heading}</h1>
                {children}
            </div>
        </div>
    );
}
