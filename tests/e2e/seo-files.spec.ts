import { expect, test } from "@playwright/test";

import { INDEXABLE_PAGES } from "../../src/shared/config/indexablePages";

function absoluteUrlHref(value: string | null): string | null {
    if (value === null) return null;
    try {
        return new URL(value).href;
    } catch {
        return null;
    }
}

test.describe("Файлы для поисковиков и ассистентов", () => {
    test("robots.txt закрывает служебные пути и ссылается на sitemap", async ({ request }) => {
        const response = await request.get("/robots.txt");
        const body = await response.text();

        expect(response.status()).toBe(200);
        expect(body).toContain("User-Agent: *");
        expect(body).toContain("Disallow: /api/");
        expect(body).toContain("User-Agent: GPTBot");
        expect(body).toContain("User-Agent: ClaudeBot");
        expect(body).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
    });

    test("sitemap.xml содержит абсолютный адрес главной", async ({ request }) => {
        const response = await request.get("/sitemap.xml");
        const body = await response.text();

        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toContain("xml");
        expect(body).toContain("<urlset");
        expect(body).toMatch(/<loc>https?:\/\/[^<]+\/<\/loc>/);
    });

    test("sitemap.xml включает товары и категории и не содержит закрытых путей", async ({
        request,
        baseURL,
    }) => {
        const body = await (await request.get("/sitemap.xml")).text();

        expect(body).toMatch(/<loc>https?:\/\/[^<]+\/product\/[^<]+<\/loc>/);
        expect(body).toMatch(/<loc>https?:\/\/[^<]+\/catalog\/[^<]+<\/loc>/);
        const entries = body.match(/<url>[\s\S]*?<\/url>/g) ?? [];
        for (const { path } of INDEXABLE_PAGES.filter(({ path }) => path.startsWith("/catalog/"))) {
            const loc = `<loc>${new URL(path, baseURL).href}</loc>`;
            const entry = entries.find((item) => item.includes(loc));
            expect(entry, `${path}: дата изменения в записи категории`).toMatch(
                /<lastmod>\d{4}-\d{2}-\d{2}T[^<]+<\/lastmod>/,
            );
        }
        for (const path of ["/cart", "/checkout", "/account", "/favorites", "/login", "/search"]) {
            expect(body).not.toMatch(new RegExp(`<loc>[^<]+${path}(\\?[^<]*)?</loc>`));
        }
        const locs = body.match(/<loc>[^<]+<\/loc>/g) ?? [];
        expect(new Set(locs).size).toBe(locs.length);
    });

    test("главная отдаёт Organization и WebSite в JSON-LD и Open Graph", async ({ page }) => {
        await page.goto("/");
        const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
        const types = blocks.map((text) => (JSON.parse(text) as { "@type": string })["@type"]);

        expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
        await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
            "content",
            /^https?:\/\/[^/]+\/?$/,
        );
    });

    test("llms.txt описывает магазин в text/plain", async ({ request }) => {
        const response = await request.get("/llms.txt");
        const body = await response.text();

        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toContain("text/plain");
        expect(body.startsWith("# Velsa\n")).toBe(true);
        expect(body).toContain("## Страницы");
        expect(body).toMatch(/\]\(https?:\/\/[^)]+\/sitemap\.xml\)/);
    });

    for (const { path } of INDEXABLE_PAGES) {
        test(`${path}: canonical и Open Graph указывают на адрес сайта`, async ({
            page,
            baseURL,
        }) => {
            const expected = new URL(path, baseURL).href;
            expect((await page.goto(path))?.status()).toBe(200);

            const canonical = page.locator('link[rel="canonical"]');
            const openGraph = page.locator('meta[property="og:url"]');
            if (path === "/") {
                // У корневого абсолютного URL завершающий слэш может не выводиться в HTML.
                await expect
                    .poll(async () => absoluteUrlHref(await canonical.getAttribute("href")))
                    .toBe(expected);
                await expect
                    .poll(async () => absoluteUrlHref(await openGraph.getAttribute("content")))
                    .toBe(expected);
                return;
            }
            await expect(canonical).toHaveAttribute("href", expected);
            await expect(openGraph).toHaveAttribute("content", expected);
        });
    }
});
