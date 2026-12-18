import "server-only";
import { createHash } from "node:crypto";

export type LegalSection = { title: string; paragraphs: string[] };
export type LegalDocument = { version: string; sections: LegalSection[] };

function plain(value: unknown, limit: number): value is string {
    return (
        typeof value === "string" &&
        value.trim().length > 0 &&
        value.length <= limit &&
        !/[<>\p{Cc}]/u.test(value)
    );
}

/** Только явно согласованный документ. Содержимое никогда не интерпретируется как HTML. */
export function parseDocument(raw: string | undefined): LegalDocument | null {
    if (!raw || raw.length > 100_000) return null;
    try {
        const data = JSON.parse(raw);
        if (
            data?.approved !== true ||
            !Array.isArray(data.sections) ||
            data.sections.length < 1 ||
            data.sections.length > 100
        )
            return null;
        const sections: LegalSection[] = [];
        for (const section of data.sections) {
            if (
                !plain(section?.title, 240) ||
                sections.some(({ title }) => title === section.title) ||
                !Array.isArray(section.paragraphs) ||
                !section.paragraphs.length ||
                section.paragraphs.length > 200 ||
                !section.paragraphs.every((p: unknown) => plain(p, 12000))
            )
                return null;
            sections.push({ title: section.title, paragraphs: section.paragraphs });
        }
        return {
            version: createHash("sha256").update(JSON.stringify(sections)).digest("hex"),
            sections,
        };
    } catch {
        return null;
    }
}

export function legalDocument(kind: "privacy" | "offer"): LegalDocument | null {
    if (process.env.NODE_ENV !== "production" && process.env.VELSA_TEST_FORMS === "isolated") {
        return {
            version: "isolated-fixture",
            sections: [
                {
                    title: "Изолированная проверка",
                    paragraphs: [
                        "Тестовый документ для проверки формы. Вводите только вымышленные данные.",
                    ],
                },
            ],
        };
    }
    return parseDocument(
        kind === "privacy" ? process.env.VELSA_PRIVACY_JSON : process.env.VELSA_OFFER_JSON,
    );
}

/** Отправка со старой вкладки не означает согласия с новой редакцией. */
export function acceptedVersion(form: FormData) {
    const current = legalDocument("privacy")?.version;
    return current && form.get("policyVersion") === current && form.get("consent") === "on"
        ? current
        : null;
}
