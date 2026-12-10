import { expect, test } from "@playwright/test";

const productName = "Вельса Классик";

async function addProductToFavorites(page: import("@playwright/test").Page) {
    await page.goto("/catalog/mattresses");
    const card = page.locator("article").filter({ hasText: productName }).first();
    await card.getByRole("button", { name: "Добавить в избранное" }).click();
    await expect(card.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
        "aria-pressed",
        "true",
    );
    await page.locator('a[href="/favorites"]:visible').first().click();
}

test.describe("Избранное", () => {
    test("показывает пустое состояние и закрыто от индексации", async ({ page }) => {
        const response = await page.goto("/favorites");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1, name: "Избранное" })).toBeVisible();
        await expect(
            page.getByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
        await expect(page).toHaveTitle(/Избранное/);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute(
            "content",
            /Сохранённые товары Velsa/,
        );
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/favorites$/);
        expect(await page.locator("h1").count()).toBe(1);

        const sitemapResponse = await page.goto("/sitemap.xml");
        expect(sitemapResponse?.status()).toBe(200);
        expect(await sitemapResponse?.text()).not.toContain("/favorites");
    });

    test("восстанавливает выбранный товар после перехода и перезагрузки", async ({ page }) => {
        const hydrationErrors: string[] = [];
        page.on("console", (message) => {
            if (
                message.type() === "error" &&
                /hydration|server rendered|didn't match/iu.test(message.text())
            ) {
                hydrationErrors.push(message.text());
            }
        });

        await addProductToFavorites(page);

        await expect(page).toHaveURL(/\/favorites$/);
        await expect(page.locator("article")).toHaveCount(1);
        await expect(page.getByRole("heading", { level: 2, name: productName })).toBeVisible();

        await page.reload();

        await expect(page.locator("article")).toHaveCount(1);
        await expect(page.getByRole("heading", { level: 2, name: productName })).toBeVisible();
        expect(hydrationErrors).toEqual([]);
    });

    test("удаление снимает отметку в каталоге и похожих товарах", async ({ page }) => {
        await addProductToFavorites(page);
        const favoriteCard = page.locator("article").filter({ hasText: productName }).first();
        await favoriteCard.getByRole("button", { name: "Убрать из избранного" }).click();
        await expect(
            page.getByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();

        await page.goto("/catalog/mattresses");
        const catalogCard = page.locator("article").filter({ hasText: productName }).first();
        await expect(
            catalogCard.getByRole("button", { name: "Добавить в избранное" }),
        ).toHaveAttribute("aria-pressed", "false");

        await page.goto("/product/velsa-comfort");
        const similarCard = page
            .getByRole("region", { name: "Похожие товары" })
            .locator("article")
            .filter({ hasText: productName });
        await expect(similarCard).toHaveCount(1);
        await expect(
            similarCard.getByRole("button", { name: "Добавить в избранное" }),
        ).toHaveAttribute("aria-pressed", "false");
    });

    test("добавляет выбранный размер в корзину, повторяет его и сохраняет другой размер отдельно", async ({
        page,
    }) => {
        await addProductToFavorites(page);

        const card = page.locator("article").filter({ hasText: productName }).first();
        const sizeSelect = card.getByRole("combobox", { name: "Размер" });
        const sizes = await sizeSelect
            .locator("option")
            .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
        expect(sizes.length).toBeGreaterThan(1);

        await sizeSelect.selectOption(sizes[0]);
        await card.getByRole("button", { name: "В корзину" }).click();
        await card.getByRole("button", { name: "В корзину" }).click();
        await sizeSelect.selectOption(sizes[1]);
        await card.getByRole("button", { name: "В корзину" }).click();

        await page
            .getByRole("navigation", { name: "Действия пользователя" })
            .getByRole("link", {
                name: /Корзина, товаров: 3/,
            })
            .click();
        await expect(page.getByRole("heading", { level: 1, name: "Корзина" })).toBeVisible();
        await expect(page.getByText("Товаров, 3 шт.")).toBeVisible();
        const productRows = page
            .locator('main ul:has(input[aria-label^="Выбрать "]) li')
            .filter({ hasText: productName });
        await expect(productRows).toHaveCount(2);
        await expect(productRows.nth(0).getByRole("spinbutton")).toHaveValue("2");
        await expect(productRows.nth(1).getByRole("spinbutton")).toHaveValue("1");
    });

    test("неизвестный сохранённый ID оставляет страницу доступной", async ({ page }) => {
        await page.addInitScript(() => {
            window.localStorage.setItem(
                "velsa-favorites",
                JSON.stringify({ state: { productIds: ["missing-product"] }, version: 1 }),
            );
        });

        const response = await page.goto("/favorites");

        expect(response?.status()).toBe(200);
        await expect(
            page.getByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Перейти в каталог" })).toBeVisible();
        await expect(page.locator("article")).toHaveCount(0);
    });

    test("недоступное localStorage оставляет страницу пустой и доступной", async ({ page }) => {
        await page.addInitScript(() => {
            const getItem = Storage.prototype.getItem;
            const removeItem = Storage.prototype.removeItem;
            Storage.prototype.getItem = function (key) {
                if (key === "velsa-favorites") {
                    throw new Error("Хранилище недоступно");
                }
                return getItem.call(this, key);
            };
            Storage.prototype.removeItem = function (key) {
                if (key === "velsa-favorites") {
                    throw new Error("Хранилище недоступно");
                }
                return removeItem.call(this, key);
            };
        });

        const response = await page.goto("/favorites");

        expect(response?.status()).toBe(200);
        await expect(
            page.getByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Перейти в каталог" })).toBeVisible();
    });
});

for (const width of [1920, 768, 375]) {
    test(`страница избранного без горизонтальной прокрутки на ширине ${width}px`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 1000 });
        await addProductToFavorites(page);

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });
}
