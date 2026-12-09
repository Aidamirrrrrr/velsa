import { expect, test } from "@playwright/test";

test.describe("Страница категории", () => {
    test("показывает заголовок, товары, сортировку и SEO-блок", async ({ page }) => {
        const response = await page.goto("/catalog/mattresses");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1, name: "Матрасы" })).toBeVisible();
        await expect(page.getByText("22 товара")).toBeVisible();
        await expect(page.locator("article")).toHaveCount(20);
        await expect(page.getByRole("navigation", { name: "Подкатегории" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Типы матрасов Velsa" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Есть вопросы?" })).toBeVisible();
    });

    test("пагинация ведёт на вторую страницу и сохраняет сортировку", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await page.getByRole("link", { name: "2", exact: true }).click();

        await expect(page).toHaveURL(/\/catalog\/mattresses\?page=2$/);
        await expect(page.locator("article")).toHaveCount(2);
        await expect(page.getByRole("link", { name: "2", exact: true })).toHaveAttribute(
            "aria-current",
            "page",
        );

        await page.locator("summary").filter({ hasText: "По популярности" }).click();
        await page.getByRole("link", { name: "Сначала дешевле" }).click();

        await expect(page).toHaveURL(/sort=price-asc/);
        await expect(page.locator("summary").filter({ hasText: "Сначала дешевле" })).toBeVisible();
    });

    test("переход в подкатегорию меняет заголовок и хлебные крошки", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await page
            .getByRole("navigation", { name: "Подкатегории" })
            .getByRole("link", { name: "Детские" })
            .click();

        await expect(page).toHaveURL(/\/catalog\/kids-mattresses$/);
        await expect(page.getByRole("heading", { level: 1, name: "Детские" })).toBeVisible();
        await expect(page.getByText("3 товара")).toBeVisible();

        const breadcrumbs = page.getByRole("navigation", { name: "Хлебные крошки" });
        await expect(breadcrumbs.getByRole("link", { name: "Главная" })).toBeVisible();
        await expect(breadcrumbs.getByRole("link", { name: "Матрасы" })).toBeVisible();
        await expect(breadcrumbs.getByRole("link", { name: "Детские" })).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    test("пустая категория показывает пустое состояние", async ({ page }) => {
        await page.goto("/catalog/pillows");

        await expect(
            page.getByRole("heading", { level: 2, name: /пока нет товаров/ }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Смотреть матрасы" })).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Страницы" })).toHaveCount(0);
    });

    test("страница содержит метаданные и структурированные данные", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await expect(page).toHaveTitle(/Матрасы/);
        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain("BreadcrumbList");
        expect(jsonLd).toContain("CollectionPage");
        expect(jsonLd).toContain("/catalog/mattresses");

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            /\/catalog\/mattresses$/,
        );
    });

    test("несуществующая категория отдаёт 404", async ({ page }) => {
        const response = await page.goto("/catalog/unknown-category");

        expect(response?.status()).toBe(404);
    });

    test("форма консультации проверяет поля и принимает заявку", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await expect(page.getByRole("textbox", { name: "Город" })).toHaveCount(0);

        await page.getByRole("button", { name: "Отправить" }).click();
        await expect(page.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
        await expect(page.getByText("Укажите российский номер телефона из 11 цифр.")).toBeVisible();

        await page.getByRole("textbox", { name: "Ваше имя" }).fill("Анна");
        await page.getByRole("textbox", { name: "Телефон" }).fill("+7 900 123-45-67");
        await page.getByRole("checkbox", { name: /Согласен на обработку/ }).check();
        await page.getByRole("button", { name: "Отправить" }).click();

        await expect(
            page.getByRole("region", { name: "Есть вопросы?" }).getByRole("status"),
        ).toContainText("перезвонит");
    });
});

for (const width of [1920, 768, 375]) {
    test(`каталог без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/catalog/mattresses");

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });
}
