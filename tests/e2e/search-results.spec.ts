import { expect, test } from "@playwright/test";

test.describe("Результаты поиска", () => {
    test.use({ javaScriptEnabled: false });

    test("GET-форма шапки открывает серверные результаты", async ({ page }) => {
        await page.goto("/");

        const searchForm = page.getByRole("search").first();
        await searchForm.getByRole("searchbox", { name: "Поиск по сайту" }).fill("Вельса Классик");
        await searchForm.getByRole("button", { name: "Найти" }).click();

        const url = new URL(page.url());
        expect(url.pathname).toBe("/search");
        expect(url.searchParams.get("q")).toBe("Вельса Классик");
        await expect(
            page.getByRole("heading", { level: 1, name: "Результаты поиска" }),
        ).toBeVisible();
        await expect(page.getByText("Найдено товаров: 2")).toBeVisible();
        await expect(
            page.getByRole("link", { name: "Вельса Классик", exact: true }),
        ).toHaveAttribute("href", "/product/velsa-classic");
        await expect(
            page.getByRole("main").getByRole("button", { name: "Добавить в избранное" }),
        ).toHaveCount(0);
        await expect(page.getByRole("main").getByRole("button", { name: "В корзину" })).toHaveCount(
            0,
        );
    });

    test("ищет по названию категории, описанию и жёсткости", async ({ page }) => {
        for (const query of ["Пружинные", "независимом пружинном блоке", "Средняя"]) {
            await page.goto(`/search?q=${encodeURIComponent(query)}`);

            await expect(
                page.getByRole("heading", { level: 1, name: "Результаты поиска" }),
            ).toBeVisible();
            await expect(
                page.getByRole("link", { name: "Вельса Классик", exact: true }),
            ).toHaveAttribute("href", "/product/velsa-classic");
            await expect(
                page.getByRole("main").getByRole("searchbox", { name: "Поиск по сайту" }),
            ).toHaveValue(query);
        }
    });

    test("показывает понятное состояние для пустого запроса", async ({ page }) => {
        const response = await page.goto("/search?q=%20%20");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("status")).toHaveText("Введите запрос для поиска товаров.");
        await expect(
            page.getByRole("main").getByRole("searchbox", { name: "Поиск по сайту" }),
        ).toHaveValue("");
    });

    test("сохраняет запрос без совпадений", async ({ page }) => {
        const response = await page.goto("/search?q=несуществующий-товар-138");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("status")).toContainText("товары не найдены");
        await expect(
            page.getByRole("main").getByRole("searchbox", { name: "Поиск по сайту" }),
        ).toHaveValue("несуществующий-товар-138");
    });

    test("отдаёт результаты в HTML, noindex и не добавляет поиск в sitemap", async ({ page }) => {
        const response = await page.goto("/search?q=Вельса%20Классик");

        expect(response?.status()).toBe(200);
        const html = await response?.text();
        expect(html).toContain("Результаты поиска");
        expect(html).toContain("Вельса Классик");
        await expect(page.getByText("Найдено товаров: 2")).toBeVisible();
        await expect(page.getByRole("link", { name: "Вельса Классик", exact: true })).toBeVisible();
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

        const sitemapResponse = await page.goto("/sitemap.xml");
        expect(sitemapResponse?.status()).toBe(200);
        expect(await sitemapResponse?.text()).not.toContain("/search");
    });
});

for (const width of [1920, 768, 375]) {
    test(`страница поиска без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/search?q=Вельса%20Классик");

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });
}
