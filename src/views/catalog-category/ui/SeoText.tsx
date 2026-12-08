import type { CatalogSeoContent } from "../config/seo";
import styles from "./CatalogCategoryPage.module.css";

type SeoTextProps = {
    content: CatalogSeoContent;
};

/**
 * SEO-блок категории: вводный текст, типы товаров, преимущества покупки
 * и призыв к действию. Рендерится на сервере и доступен без JavaScript.
 */
export function SeoText({ content }: SeoTextProps) {
    return (
        <section className={styles.catalog__seo} aria-label="Описание категории">
            <p className={styles.catalog__seoIntro}>{content.intro}</p>

            {content.types && (
                <div className={styles.catalog__seoGroup}>
                    <h2 className={styles.catalog__seoTitle}>{content.types.title}</h2>
                    <dl className={styles.catalog__seoTypes}>
                        {content.types.items.map((item) => (
                            <div className={styles.catalog__seoType} key={item.term}>
                                <dt className={styles.catalog__seoTerm}>{item.term}</dt>
                                <dd className={styles.catalog__seoDefinition}>{item.text}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            )}

            <div className={styles.catalog__seoGroup}>
                <h2 className={styles.catalog__seoTitle}>{content.advantagesTitle}</h2>
                <ul className={styles.catalog__seoList}>
                    {content.advantages.map((advantage) => (
                        <li key={advantage}>{advantage}</li>
                    ))}
                </ul>
            </div>

            <div className={styles.catalog__cta}>
                <h2 className={styles.catalog__ctaTitle}>{content.cta.title}</h2>
                <p className={styles.catalog__ctaText}>{content.cta.text}</p>
            </div>
        </section>
    );
}
