import { expect, test, type Page } from "@playwright/test";

async function addFirstProductFromCatalog(page: Page) {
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

    test("итог под товарами на планшете без изменения порядка клавиатуры", async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 900 });
        await addFirstProductFromCatalog(page);
        await page.getByRole("link", { name: /Корзина, товаров: 1/ }).click();
        await expect(page).toHaveURL(/\/cart$/);

        const row = page.getByRole("listitem").filter({ has: page.getByLabel(/Количество:/) });
        const summary = page.getByRole("complementary", { name: "Итого", exact: true });
        const checkout = summary.getByRole("link", { name: "Перейти к оформлению" });

        await expect(row).toHaveCount(1);
        await expect(checkout).toHaveAttribute("href", "/checkout");

        for (const width of [1024, 1366]) {
            await page.setViewportSize({ width, height: 900 });
            const item = (await row.boundingBox())!;
            const total = (await summary.boundingBox())!;
            if (width === 1024) {
                expect(total.y).toBeGreaterThanOrEqual(item.y + item.height);
                expect(total.x).toBeCloseTo(item.x, 0);
                expect(total.width).toBeCloseTo(item.width, 0);
            } else {
                expect(total.x).toBeGreaterThanOrEqual(item.x + item.width);
            }
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }

        await page.setViewportSize({ width: 1024, height: 900 });
        const selection = row.getByRole("checkbox");
        const amount = summary.locator('[aria-live="polite"]');
        const selectedAmount = await amount.innerText();
        await selection.focus();
        await page.keyboard.press("Space");
        await expect(selection).not.toBeChecked();
        await expect(summary).toContainText("Товаров, 0 шт.");
        await expect(amount).not.toHaveText(selectedAmount);
        await expect(summary.getByRole("button", { name: "Перейти к оформлению" })).toBeDisabled();

        await page.keyboard.press("Space");
        await expect(selection).toBeChecked();
        await expect(summary).toContainText("Товаров, 1 шт.");
        await expect(amount).toHaveText(selectedAmount);
        await row.getByRole("button", { name: /^Увеличить количество/ }).focus();
        await page.keyboard.press("Tab");
        await expect(checkout).toBeFocused();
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

async function expectRecommendationsToFit(page: Page) {
    const region = page.getByRole("region", { name: "Рекомендуемые товары" });
    await expect(region.getByRole("heading", { level: 2 })).toBeVisible();
    const arrows = region.getByRole("button", { name: /^Прокрутить «Рекомендуемые товары»/ });
    await expect(arrows).toHaveCount(2);
    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    const getEdges = (element: Element) => {
        const { left, right } = element.getBoundingClientRect();
        return { left, right };
    };
    const bounds = await region.evaluate(getEdges);
    for (const arrow of await arrows.all()) {
        await expect(arrow).toBeVisible();
        const rect = await arrow.evaluate(getEdges);
        expect(rect.left).toBeGreaterThanOrEqual(bounds.left - 1);
        expect(rect.right).toBeLessThanOrEqual(bounds.right + 1);
    }
}

for (const width of [1920, 768, 375]) {
    test(`корзина без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/cart");
        await expect(page.getByRole("heading", { level: 1, name: "Корзина" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Ваша корзина пуста" })).toBeVisible();
        await expectRecommendationsToFit(page);

        const recommendations = page.getByRole("region", { name: "Рекомендуемые товары" });
        await recommendations.getByRole("button", { name: "В корзину" }).first().click();
        await expect(page.getByLabel(/Количество:/)).toHaveValue("1");
        await expectRecommendationsToFit(page);
    });
}
