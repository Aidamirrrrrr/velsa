// @vitest-environment node
import { describe, expect, it } from "vitest";

import { DISALLOWED_PATHS } from "./crawlerPolicy";
import { buildOrganizationJsonLd, buildWebSiteJsonLd, serializeJsonLd } from "./jsonLd";
import { buildLlmsTxt } from "./llmsTxt";
import { buildPageMetadata } from "./metadata";
import { MAX_SITEMAP_URLS, buildCatalogSitemap, mergeSitemaps } from "./sitemap";

const SITE = "https://velsa.ru";
const date = new Date("2026-12-01T00:00:00Z");
const opts = { changeFrequency: "weekly", priority: 0.6 } as const;

describe("карта сайта с каталогом", () => {
    it("добавляет товар с датой изменения и кодирует slug", () => {
        const entries = buildCatalogSitemap(
            SITE,
            "product",
            [{ slug: "ortho 1", updatedAt: date }],
            opts,
        );
        expect(entries[0]).toMatchObject({
            url: `${SITE}/product/ortho%201`,
            lastModified: date,
        });
    });

    it("сохраняет одну запись с приоритетом реестра и датой категории из каталога", () => {
        const merged = mergeSitemaps(
            SITE,
            [{ url: `${SITE}/catalog/pillows`, priority: 0.8 }],
            [{ url: `${SITE}/catalog/pillows`, priority: 0.1, lastModified: date }],
        );
        expect(merged).toHaveLength(1);
        expect(merged[0]).toMatchObject({ priority: 0.8, lastModified: date });
    });

    it("отсекает закрытые пути и поиск, но не похожие страницы", () => {
        const blocked = [...DISALLOWED_PATHS.map((p) => p.replace(/\/$/, "")), "/search"].map(
            (path) => ({ url: `${SITE}${path}` }),
        );
        const merged = mergeSitemaps(
            SITE,
            blocked,
            [{ url: `${SITE}/search?q=a` }],
            [{ url: `${SITE}/product/cart-topper` }, { url: `${SITE}/` }],
        );
        expect(merged.map((e) => e.url)).toEqual([`${SITE}/`, `${SITE}/product/cart-topper`]);
    });

    it("оставляет товар и категорию со slug search", () => {
        const merged = mergeSitemaps(SITE, [
            { url: `${SITE}/product/search` },
            { url: `${SITE}/catalog/search` },
            { url: `${SITE}/search` },
        ]);
        expect(merged.map((e) => e.url)).toEqual([
            `${SITE}/catalog/search`,
            `${SITE}/product/search`,
        ]);
    });

    it("выбрасывает ошибку при превышении предела и принимает ровно предел", () => {
        const make = (n: number) =>
            Array.from({ length: n }, (_, i) => ({ url: `${SITE}/product/p${i}` }));
        expect(mergeSitemaps(SITE, make(MAX_SITEMAP_URLS))).toHaveLength(MAX_SITEMAP_URLS);
        expect(() => mergeSitemaps(SITE, make(MAX_SITEMAP_URLS + 1))).toThrow(/индекс sitemap/);
    });
});

describe("buildPageMetadata", () => {
    it("задаёт canonical и Open Graph с тем же адресом", () => {
        const meta = buildPageMetadata({
            path: "/about",
            title: "О компании",
            description: "Текст",
        });
        expect(meta.alternates?.canonical).toBe("/about");
        expect(meta.openGraph).toMatchObject({
            url: "/about",
            title: "О компании",
            type: "website",
        });
    });

    it("берёт заголовок Open Graph из absolute", () => {
        const meta = buildPageMetadata({
            path: "/",
            title: { absolute: "Velsa" },
            description: "d",
        });
        expect(meta.openGraph).toMatchObject({ title: "Velsa" });
    });
});

describe("JSON-LD главной", () => {
    it("описывает организацию и сайт без контактов-заглушек", () => {
        const org = buildOrganizationJsonLd(SITE);
        expect(org).toMatchObject({ "@type": "Organization", url: `${SITE}/` });
        expect(JSON.stringify(org)).not.toMatch(/telephone|email/);
        expect(buildWebSiteJsonLd(SITE).potentialAction.target.urlTemplate).toBe(
            `${SITE}/search?q={search_term_string}`,
        );
    });

    it("экранирует закрывающий тег", () => {
        expect(serializeJsonLd({ a: "</script>" })).not.toContain("<");
    });
});

describe("llms.txt", () => {
    it("ссылается на sitemap.xml", () => {
        const text = buildLlmsTxt({
            siteUrl: SITE,
            name: "Velsa",
            description: "d",
            facts: [],
            pages: [],
        });
        expect(text).toContain(`[sitemap.xml](${SITE}/sitemap.xml)`);
    });
});
