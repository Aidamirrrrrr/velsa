import { expect, test } from "@playwright/test";

async function addFirstProductFromCatalog(page: import("@playwright/test").Page) {
    await page.goto("/catalog/mattresses");
    await page.getByRole("button", { name: "В корзину" }).first().click();
    await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
}

test.describe("Корзина", () => {
    test("пустая корзина показывает пояснение и ссылку в каталог", async ({ page }) => {
        const response = await page.goto("/cart");

        expect(response?.status()).toBe(200);
        await expect(page).toHaveTitle(/Корзина/);
        await expect(page.getByRole("heading", { level: 1, name: "Корзина" })).toBeVisible();
        await expect(
            page.getByRole("heading", { level: 2, name: "Ваша корзина пуста" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
        await expect(page.getByRole("link", { name: "Вернуться к покупкам" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
    });

    test("товар из каталога попадает в корзину и меняет количество", async ({ page }) => {
        await addFirstProductFromCatalog(page);

        await page.getByRole("link", { name: /Корзина, товаров: 1/ }).click();

        await expect(page).toHaveURL(/\/cart$/);
        const quantity = page.getByLabel(/Количество:/);
        await expect(quantity).toHaveValue("1");
        await expect(page.getByText("Товаров, 1 шт.")).toBeVisible();

        await page.getByRole("button", { name: /Увеличить количество/ }).click();

        await expect(quantity).toHaveValue("2");
        await expect(page.getByText("Товаров, 2 шт.")).toBeVisible();
    });

    test("удаление последней позиции показывает пустое состояние", async ({ page }) => {
        await addFirstProductFromCatalog(page);
        await page.getByRole("link", { name: /Корзина, товаров: 1/ }).click();

        await page
            .locator("li")
            .getByRole("button", { name: /^Удалить / })
            .first()
            .click();

        await expect(
            page.getByRole("heading", { level: 2, name: "Ваша корзина пуста" }),
        ).toBeVisible();
    });

    test("выбор товаров меняет итог и блокирует оформление", async ({ page }) => {
        await addFirstProductFromCatalog(page);
        await page.getByRole("link", { name: /Корзина, товаров: 1/ }).click();

        await expect(page.getByRole("link", { name: "Перейти к оформлению" })).toHaveAttribute(
            "href",
            "/checkout",
        );

        await page.getByRole("checkbox", { name: "Выбрать всё" }).click();

        await expect(page.getByRole("button", { name: "Перейти к оформлению" })).toBeDisabled();
        await expect(
            page.getByText("Выберите хотя бы один товар, чтобы перейти к оформлению."),
        ).toBeVisible();
    });

    test("страница закрыта от индексации", async ({ page }) => {
        await page.goto("/cart");

        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/cart$/);
    });

    test("показывает рекомендуемые товары из хитов", async ({ page }) => {
        await page.goto("/cart");

        const recommendations = page.getByRole("region", { name: "Рекомендуемые товары" });
        await expect(recommendations).toBeVisible();
        await expect(recommendations.locator("article")).not.toHaveCount(0);
    });
});

for (const width of [1920, 768, 375]) {
    test(`корзина без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await addFirstProductFromCatalog(page);
        await page.getByRole("link", { name: /Корзина, товаров: 1/ }).click();

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });
}
