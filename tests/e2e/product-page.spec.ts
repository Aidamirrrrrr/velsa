import { expect, test } from "@playwright/test";

test.describe("Страница товара", () => {
    test("показывает товар, цену, размеры и крошки", async ({ page }) => {
        const response = await page.goto("/product/velsa-classic");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1, name: "Вельса Классик" })).toBeVisible();
        await expect(page.getByText("Характеристики")).toBeVisible();
        await expect(page.locator("#main").getByText("Доставка и оплата")).toBeVisible();
        await expect(page.getByRole("link", { name: "Вельса Классик" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        await expect(page.getByRole("link", { name: "Пружинные" })).toHaveAttribute(
            "href",
            "/catalog/spring-mattresses",
        );
    });

    test("показывает слои матраса и документы товара", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        await expect(page.getByRole("heading", { name: "Слои матраса" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Пена" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Файлы и документы" })).toBeVisible();
        await expect(page.getByRole("link", { name: /Состав матраса/ })).toHaveAttribute(
            "href",
            "/documents/velsa-classic-composition.txt",
        );
    });

    test("не показывает пустые секции материалов", async ({ page }) => {
        await page.goto("/product/velsa-comfort");

        await expect(page.getByRole("heading", { name: "Слои матраса" })).toHaveCount(0);
        await expect(page.getByRole("heading", { name: "Файлы и документы" })).toHaveCount(0);
    });

    test("переход из каталога открывает карточку товара", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await page.getByRole("link", { name: "Вельса Классик" }).first().click();

        await expect(page).toHaveURL(/\/product\/velsa-classic$/);
        await expect(page.getByRole("heading", { level: 1, name: "Вельса Классик" })).toBeVisible();
    });

    test("добавление в корзину обновляет счётчик в шапке", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        await page.getByLabel("Размеры").selectOption({ index: 1 });
        await page.getByRole("button", { name: "В корзину" }).first().click();

        await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
        await expect(page.getByRole("status").filter({ hasText: "Товар добавлен" })).toBeVisible();
    });

    test("страница содержит метаданные и структурированные данные", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        await expect(page).toHaveTitle(/Вельса Классик/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            /\/product\/velsa-classic$/,
        );

        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain('"@type":"Product"');
        expect(jsonLd).toContain('"priceCurrency":"RUB"');
    });

    test("миниатюра переключает основное изображение клавишей Space", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        const thumbnails = page
            .getByRole("group", { name: "Выбор изображения" })
            .getByRole("button");
        const secondThumbnail = thumbnails.nth(1);
        const thumbnailLabel = await secondThumbnail.getAttribute("aria-label");
        const imageAlt = thumbnailLabel?.replace("Показать изображение: ", "");

        expect(imageAlt).toBeTruthy();
        await secondThumbnail.focus();
        await page.keyboard.press("Space");

        await expect(secondThumbnail).toHaveAttribute("aria-pressed", "true");
        await expect(
            page.getByRole("group", { name: `Основное изображение: ${imageAlt}` }),
        ).toBeVisible();
    });

    test("несуществующий товар отдаёт 404", async ({ page }) => {
        const response = await page.goto("/product/unknown-product");

        expect(response?.status()).toBe(404);
    });

    test("товар без остатка показывает недоступность и не покупается", async ({ page }) => {
        await page.goto("/product/velsa-premium");

        await expect(page.locator("#main").getByText("Нет в наличии").first()).toBeVisible();
        const button = page.getByRole("button", { name: "Нет в наличии" }).first();
        await expect(button).toBeDisabled();

        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain('"availability":"https://schema.org/OutOfStock"');
    });

    test("товар под заказ оформляется как предзаказ", async ({ page }) => {
        await page.goto("/product/velsa-comfort");

        await expect(page.locator("#main").getByText("Под заказ").first()).toBeVisible();
        await expect(page.getByText(/Менеджер уточнит сроки/).first()).toBeVisible();

        await page.getByRole("button", { name: "Оформить предзаказ" }).first().click();

        await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
    });

    test("карточка товара без остатка не добавляет его в корзину", async ({ page }) => {
        await page.goto("/catalog/spring-mattresses");

        const card = page.locator("article").filter({ hasText: "Вельса Премиум" }).first();
        await expect(card.getByText("Нет в наличии", { exact: true }).first()).toBeVisible();
        await expect(card.getByRole("button", { name: "Нет в наличии" })).toBeDisabled();
    });
});

for (const width of [1920, 768, 375]) {
    test(`страница товара без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/product/velsa-classic");

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });

    test(`состояния наличия без горизонтальной прокрутки на ширине ${width}px`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 1000 });

        for (const slug of ["velsa-comfort", "velsa-premium"]) {
            await page.goto(`/product/${slug}`);
            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );

            expect(overflow).toBeLessThanOrEqual(1);
        }
    });
}
