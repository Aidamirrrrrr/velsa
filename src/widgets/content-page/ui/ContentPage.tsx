import { ContentPageLayout } from "./ContentPageLayout";

import type { ContentBlock, ContentSection } from "../model/types";
import styles from "./contentPage.module.css";

export type ContentPageProps = {
    title: string;
    /** Путь страницы для хлебных крошек, например `/warranty`. */
    path: string;
    sections: readonly ContentSection[];
};

function Block({ block }: { block: ContentBlock }) {
    if (block.type === "list") {
        return (
            <ul className={styles["content-page__list"]}>
                {block.items.map((item) => (
                    <li key={item}>{item}</li>
                ))}
            </ul>
        );
    }

    if (block.type === "ordered-list") {
        return (
            <ol className={styles["content-page__list"]}>
                {block.items.map((item) => (
                    <li key={item}>{item}</li>
                ))}
            </ol>
        );
    }

    return <p className={styles["content-page__paragraph"]}>{block.text}</p>;
}

/**
 * Шаблон текстовой страницы (`Гарантия`, `638:31879`): хлебные крошки,
 * заголовок `h1` и разделы с заголовками `h2`. Контент рендерится на сервере.
 */
export function ContentPage({ title, path, sections }: ContentPageProps) {
    const breadcrumbs = [
        { href: "/", label: "Главная" },
        { href: path, label: title },
    ];

    return (
        <ContentPageLayout breadcrumbs={breadcrumbs} heading={title}>
            <div className={styles["content-page__sections"]}>
                {sections.map((section) => (
                    <section key={section.title} className={styles["content-page__section"]}>
                        <h2 className={styles["content-page__section-title"]}>{section.title}</h2>
                        <div className={styles["content-page__body"]}>
                            {section.blocks.map((block, index) => (
                                <Block key={index} block={block} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </ContentPageLayout>
    );
}
