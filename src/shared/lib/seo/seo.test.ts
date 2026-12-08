// @vitest-environment node
import { describe, expect, it } from "vitest";

import type { IndexablePage } from "@/shared/config";

import {
    AI_SEARCH_AGENTS,
    AI_TRAINING_AGENTS,
    DISALLOWED_PATHS,
    buildRobots,
} from "./crawlerPolicy";
import { buildLlmsTxt } from "./llmsTxt";
import { absoluteUrl, buildSitemap } from "./sitemap";

const SITE = "https://velsa.ru";

const pages: IndexablePage[] = [
    {
        path: "/",
        title: "Главная",
        description: "Каталог матрасов.",
        changeFrequency: "weekly",
        priority: 1,
    },
    {
        path: "/catalog/mattresses",
        title: "Матрасы",
        description: "Все матрасы.",
        changeFrequency: "daily",
        priority: 0.8,
    },
];

describe("buildRobots", () => {
    const robots = buildRobots(SITE);
    const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];

    it("разрешает сайт и закрывает служебные пути для всех агентов", () => {
        const all = rules.find((rule) => rule.userAgent === "*");
        expect(all?.allow).toBe("/");
        expect(all?.disallow).toEqual([...DISALLOWED_PATHS]);
        expect(DISALLOWED_PATHS).toContain("/api/");
    });

    it("содержит явные группы для AI-краулеров поиска и обучения", () => {
        const agents = rules.flatMap((rule) =>
            Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent],
        );
        for (const agent of ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
            expect(agents).toContain(agent);
        }
        for (const group of [AI_SEARCH_AGENTS, AI_TRAINING_AGENTS]) {
            const rule = rules.find(
                (item) => Array.isArray(item.userAgent) && item.userAgent[0] === group[0],
            );
            expect(rule?.disallow).toEqual([...DISALLOWED_PATHS]);
        }
    });

    it("ссылается на абсолютный адрес sitemap", () => {
        expect(robots.sitemap).toBe("https://velsa.ru/sitemap.xml");
    });
});

describe("buildSitemap", () => {
    it("строит абсолютные URL только для страниц реестра", () => {
        expect(buildSitemap(SITE, pages)).toEqual([
            { url: "https://velsa.ru/", changeFrequency: "weekly", priority: 1 },
            { url: "https://velsa.ru/catalog/mattresses", changeFrequency: "daily", priority: 0.8 },
        ]);
    });

    it("собирает адрес без двойных слэшей", () => {
        expect(absoluteUrl(SITE, "/")).toBe("https://velsa.ru/");
        expect(absoluteUrl(SITE, "/about")).toBe("https://velsa.ru/about");
    });
});

describe("buildLlmsTxt", () => {
    const text = buildLlmsTxt({
        siteUrl: SITE,
        name: "Velsa",
        description: "Матрасы от производителя.",
        facts: ["Собственное производство."],
        pages,
    });

    it("начинается с названия и описания цитатой", () => {
        expect(text.split("\n").slice(0, 3)).toEqual([
            "# Velsa",
            "",
            "> Матрасы от производителя.",
        ]);
    });

    it("содержит факты и ссылки на страницы с описаниями", () => {
        expect(text).toContain("- Собственное производство.");
        expect(text).toContain("## Страницы");
        expect(text).toContain("- [Главная](https://velsa.ru/): Каталог матрасов.");
        expect(text).toContain("- [Матрасы](https://velsa.ru/catalog/mattresses): Все матрасы.");
        expect(text.endsWith("\n")).toBe(true);
    });
});
