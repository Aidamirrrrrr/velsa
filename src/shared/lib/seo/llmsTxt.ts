import type { IndexablePage } from "@/shared/config";

import { absoluteUrl } from "./sitemap";

export type LlmsTxtInput = {
    siteUrl: string;
    name: string;
    description: string;
    /** Короткие проверяемые факты о магазине, по одному на пункт. */
    facts: readonly string[];
    pages: readonly IndexablePage[];
};

/**
 * Собирает llms.txt по формату llmstxt.org: заголовок с названием, описание цитатой,
 * факты и раздел со ссылками на страницы с описаниями.
 */
export function buildLlmsTxt({ siteUrl, name, description, facts, pages }: LlmsTxtInput): string {
    const lines = [
        `# ${name}`,
        "",
        `> ${description}`,
        "",
        ...facts.map((fact) => `- ${fact}`),
        "",
        "## Страницы",
        "",
        ...pages.map(
            (page) => `- [${page.title}](${absoluteUrl(siteUrl, page.path)}): ${page.description}`,
        ),
        "",
        "## Карта сайта",
        "",
        `- [sitemap.xml](${absoluteUrl(siteUrl, "/sitemap.xml")}): полный список страниц, включая товары`,
    ];

    return `${lines.join("\n")}\n`;
}
