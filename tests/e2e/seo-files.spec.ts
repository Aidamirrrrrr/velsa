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

    test("llms.txt описывает магазин в text/plain", async ({ request }) => {
        const response = await request.get("/llms.txt");
        const body = await response.text();

        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toContain("text/plain");
        expect(body.startsWith("# Velsa\n")).toBe(true);
        expect(body).toContain("## Страницы");
    });

    test("главная имеет абсолютный canonical", async ({ page }) => {
        await page.goto("/");

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            /^https?:\/\/[^/]+\/?$/,
        );
    });
});
