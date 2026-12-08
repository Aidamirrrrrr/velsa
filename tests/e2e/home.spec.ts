import { expect, test } from "@playwright/test";

test("главная страница отвечает 200", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
});

test.describe("Главная: статичные блоки", () => {
    test("индексируемый контент есть в HTML без JavaScript", async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await page.goto("/");

        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            "Большой выбор матрасов от производителя",
        );
        await expect(
            page.getByRole("heading", { name: "Матрасы для дома, гостиниц и отелей" }),
        ).toBeVisible();
        await expect(page.getByRole("main").getByRole("link", { name: "Подушки" })).toHaveAttribute(
            "href",
            "/catalog/pillows",
        );
        await context.close();
    });

    test("карусели товаров доступны в HTML без JavaScript", async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await page.goto("/");

        const hits = page.getByRole("region", { name: "Хиты продаж" });
        const newItems = page.getByRole("region", { name: "Новинки" });
        await expect(hits.getByRole("listitem").first()).toBeVisible();
        await expect(newItems.getByRole("listitem").first()).toBeVisible();
        await expect(hits.getByRole("link").first()).toHaveAttribute("href", /\/product\//);
        await expect(newItems.getByRole("link").first()).toHaveAttribute("href", /\/product\//);
        await context.close();
    });

    test("фото первого экрана загружается сразу", async ({ page }) => {
        await page.goto("/");

        const hero = page.getByRole("img", { name: "Спальня с кроватью и матрасом Velsa" });
        await expect(hero).toHaveAttribute("loading", "eager");
        await expect(hero).toHaveAttribute("fetchpriority", "high");
    });

    for (const width of [1920, 768, 375]) {
        test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto("/");

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(overflow).toBe(false);
        });
    }
});
