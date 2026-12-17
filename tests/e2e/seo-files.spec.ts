import { expect, test } from "@playwright/test";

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
    }) => {
        const body = await (await request.get("/sitemap.xml")).text();

        expect(body).toMatch(/<loc>https?:\/\/[^<]+\/product\/[^<]+<\/loc>/);
        expect(body).toMatch(/<loc>https?:\/\/[^<]+\/catalog\/[^<]+<\/loc>/);
        expect(body).toContain("<lastmod>");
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

    test("главная имеет абсолютный canonical", async ({ page }) => {
        await page.goto("/");

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            /^https?:\/\/[^/]+\/?$/,
        );
    });
});
