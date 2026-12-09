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

test.describe("Страница «О компании»", () => {
    test("контент и хлебные крошки доступны без JavaScript", async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        const response = await page.goto("/about");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toContainText(
            "Наша цель — помочь каждому клиенту",
        );
        await expect(
            page.getByRole("heading", { level: 2, name: "Подтверждение качества продукции" }),
        ).toBeVisible();
        await expect(page.getByText("Смотреть сертификаты")).toBeVisible();

        const crumbs = page.getByRole("navigation", { name: "Хлебные крошки" });
        await expect(crumbs.getByRole("link", { name: "Главная" })).toHaveAttribute("href", "/");
        await expect(crumbs.getByRole("link", { name: "О компании" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        await expect(page.getByRole("link", { name: "8 800 000-00-00" }).first()).toHaveAttribute(
            "href",
            "tel:+78000000000",
        );
        await expect(
            page.getByRole("link", { name: "velsa-matrases@mail.ru" }).first(),
        ).toHaveAttribute("href", "mailto:velsa-matrases@mail.ru");
        await context.close();
    });

    test("страница есть в sitemap.xml и llms.txt", async ({ request }) => {
        const sitemap = await (await request.get("/sitemap.xml")).text();
        const llms = await (await request.get("/llms.txt")).text();

        expect(sitemap).toMatch(/<loc>https?:\/\/[^<]+\/about<\/loc>/);
        expect(llms).toContain("[О компании]");
        expect(llms).toContain("/about");
    });

    test("страница содержит метаданные, canonical и BreadcrumbList", async ({ page }) => {
        await page.goto("/about");

        await expect(page).toHaveTitle(/О компании — Velsa/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/about$/);

        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain("BreadcrumbList");
        expect(jsonLd).toContain("/about");
    });

    for (const width of [1920, 768, 375]) {
        test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto("/about");

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(overflow).toBe(false);
        });
    }
});
