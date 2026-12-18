import { connection } from "next/server";
import { legalDocument } from "@/shared/api/legal";
import { ContentPage } from "@/widgets/content-page";

export async function LegalPage({ kind }: { kind: "privacy" | "offer" }) {
    await connection();
    const document = legalDocument(kind);
    const privacy = kind === "privacy";
    const title = privacy ? "Политика конфиденциальности" : "Публичная оферта";
    const pending = {
        title: "Документ готовится",
        paragraphs: [
            privacy
                ? "Приём заявок приостановлен. После публикации политики здесь появятся сведения об обработке данных."
                : "Условия покупки ещё не опубликованы. До публикации оферты оформить заказ нельзя.",
        ],
    };
    const preview =
        privacy && process.env.NODE_ENV === "development" && !document
            ? (await import("./preview")).preview
            : [];
    const sections = document?.sections ?? [pending, ...preview];
    return (
        <ContentPage
            title={title}
            path={privacy ? "/privacy" : "/offer"}
            sections={sections.map(({ title, paragraphs }) => ({
                title,
                blocks: paragraphs.map((text) => ({ type: "paragraph" as const, text })),
            }))}
        />
    );
}
