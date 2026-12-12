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
        await expect(
            page.getByRole("heading", { level: 1, name: "Избранные товары" }),
        ).toBeVisible();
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

        await expect(page.getByRole("list", { name: "Товары в избранном" })).toBeVisible();
        const card = page.locator("article").filter({ hasText: productName }).first();
        await expect(card).toBeVisible();
        const sizeSelect = card.getByRole("combobox", { name: "Размер" });
        await expect(sizeSelect).toBeVisible();
        await expect(sizeSelect.locator("option").nth(1)).toBeAttached();
        const sizes = await sizeSelect.locator("option").evaluateAll((options) =>
            options.map((option) => ({
                value: (option as HTMLOptionElement).value,
                label: option.textContent?.trim() ?? "",
            })),
        );
        const selectedSizeLabel = card.locator("[class*='product-card__size-value']");
        const cartLink = page
            .getByRole("navigation", { name: "Действия пользователя" })
            .getByRole("link", { name: /Корзина/ });
        expect(sizes.length).toBeGreaterThan(1);

        await sizeSelect.selectOption(sizes[0].value);
        await expect(sizeSelect).toHaveValue(sizes[0].value);
        await expect(selectedSizeLabel).toHaveText(sizes[0].label);
        await card.getByRole("button", { name: "В корзину" }).click();
        await expect(cartLink).toHaveAccessibleName("Корзина, товаров: 1");
        await card.getByRole("button", { name: "В корзину" }).click();
        await expect(cartLink).toHaveAccessibleName("Корзина, товаров: 2");
        await sizeSelect.selectOption(sizes[1].value);
        await expect(sizeSelect).toHaveValue(sizes[1].value);
        await expect(selectedSizeLabel).toHaveText(sizes[1].label);
        await card.getByRole("button", { name: "В корзину" }).click();
        await expect(cartLink).toHaveAccessibleName("Корзина, товаров: 3");

        await cartLink.click();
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

for (const [width, columns] of [
    [1920, 4],
    [768, 2],
    [375, 2],
]) {
    test(`избранное на ширине ${width}px: ${columns} карточки в ряд без прокрутки`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/catalog/mattresses");
        const add = page.getByRole("button", { name: "Добавить в избранное" });
        for (let index = 0; index < 4; index++) {
            await add.first().click();
        }
        await page.locator('a[href="/favorites"]:visible').first().click();

        const cards = page.getByRole("list", { name: "Товары в избранном" }).getByRole("article");
        await expect(cards).toHaveCount(4);
        const firstRow = await cards.evaluateAll((items) => {
            const tops = items.map((item) => item.getBoundingClientRect().top);
            return tops.filter((top) => top === tops[0]).length;
        });
        expect(firstRow).toBe(columns);
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(1);
    });
}

test("переход к компактной карточке не сбрасывает выбранный размер", async ({ page }) => {
    await addProductToFavorites(page);

    const card = page.getByRole("list", { name: "Товары в избранном" }).getByRole("article");
    const size = card.getByRole("combobox", { name: "Размер" });
    const [selected] = await size.selectOption({ index: 1 });
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(card).toHaveAttribute("data-size", "small");
    await expect(size).toHaveValue(selected);

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(card).toHaveAttribute("data-size", "normal");
    await expect(size).toHaveValue(selected);
});
