import type { Metadata } from "next";
import { connection } from "next/server";
import NextLink from "next/link";
import { parseDocument } from "@/shared/api/legal";
import { ContentPageLayout } from "@/widgets/content-page";
import styles from "./LegalIndex.module.css";

const title = "Документы и реквизиты";
const description =
    "Документы магазина Velsa: условия использования, возврат, файлы cookie и сведения о продавце.";
export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/legal" },
    openGraph: { type: "website", title, description, url: "/legal" },
    robots: { index: false, follow: true },
};

export default async function LegalIndex() {
    await connection();
    const documents = [
        ["terms", "Пользовательское соглашение", process.env.VELSA_TERMS_JSON],
        ["cookies", "Файлы cookie", process.env.VELSA_COOKIES_JSON],
        ["returns", "Возврат и обмен", process.env.VELSA_RETURNS_JSON],
        ["details", "Реквизиты продавца", process.env.VELSA_DETAILS_JSON],
    ] as const;
    return (
        <ContentPageLayout
            heading={title}
            breadcrumbs={[
                { label: "Главная", href: "/" },
                { label: title, href: "/legal" },
            ]}
        >
            <nav aria-label="Документы магазина" className={styles.legal__navigation}>
                <NextLink href="/privacy">Политика конфиденциальности</NextLink>
                <NextLink href="/offer">Публичная оферта</NextLink>
                <NextLink href="/warranty">Гарантия</NextLink>
                <NextLink href="/delivery">Доставка и оплата</NextLink>
            </nav>
            <div className={styles.legal__sections}>
                {documents.map(([id, label, raw]) => {
                    const document = parseDocument(raw);
                    return (
                        <section key={id} id={id} aria-labelledby={"legal-" + id}>
                            <h2 id={"legal-" + id}>{label}</h2>
                            {document ? (
                                document.sections.map((section) => (
                                    <div key={section.title}>
                                        <h3>{section.title}</h3>
                                        {section.paragraphs.map((text, index) => (
                                            <p key={index}>{text}</p>
                                        ))}
                                    </div>
                                ))
                            ) : (
                                <p>Информация пока не опубликована.</p>
                            )}
                        </section>
                    );
                })}
            </div>
        </ContentPageLayout>
    );
}
