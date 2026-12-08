import { expect, test } from "@playwright/test";

test.describe("Страница «Гарантия»", () => {
    test("контент и хлебные крошки доступны без JavaScript", async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        const response = await page.goto("/warranty");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Гарантия");
        await expect(page.getByRole("heading", { level: 2, name: "Запрещается:" })).toBeVisible();
        const crumbs = page.getByRole("navigation", { name: "Хлебные крошки" });
        await expect(crumbs.getByRole("link", { name: "Главная" })).toHaveAttribute("href", "/");
        await context.close();
    });

    test("страница есть в sitemap.xml", async ({ request }) => {
        const body = await (await request.get("/sitemap.xml")).text();

        expect(body).toMatch(/<loc>https?:\/\/[^<]+\/warranty<\/loc>/);
    });

    for (const width of [1920, 768, 375]) {
        test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto("/warranty");

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(overflow).toBe(false);
        });
    }
});
