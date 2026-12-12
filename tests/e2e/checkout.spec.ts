import { expect, test } from "@playwright/test";

async function addFirstProductFromCatalog(page: import("@playwright/test").Page) {
    await page.goto("/catalog/mattresses");
    await page.getByRole("button", { name: "В корзину" }).first().click();
    await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
}

test.describe("Оформление заказа", () => {
    test("пустая корзина предлагает перейти в каталог", async ({ page }) => {
        const response = await page.goto("/checkout");

        expect(response?.status()).toBe(200);
        await expect(
            page.getByRole("heading", { level: 1, name: "Оформление заказа" }),
        ).toBeVisible();
        await expect(
            page.getByRole("heading", { name: "В корзине пока нет товаров" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Вернуться в корзину" })).toHaveAttribute(
            "href",
            "/cart",
        );
    });

    test("показывает ошибки обязательных полей и не оформляет заказ", async ({ page }) => {
        await addFirstProductFromCatalog(page);
        await page.goto("/checkout");

        await page.getByRole("button", { name: "Оформить заказ" }).click();

        await expect(page.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
        await expect(page.getByText(/Без согласия на обработку данных/)).toBeVisible();
        await expect(
            page.getByRole("list", { name: "Состав заказа" }).getByRole("listitem"),
        ).toHaveCount(1);
    });

    test("оформляет заказ из корзины и очищает её", async ({ page }) => {
        await addFirstProductFromCatalog(page);
        await page.goto("/checkout");

        await page.getByLabel("Имя*").fill("Анна Тестовая");
        await page.getByLabel("Телефон*").fill("+7 900 000-00-01");
        await page.getByLabel("Комментарий к заказу").fill("e2e");
        await page.getByLabel("Принимаю условия публичной оферты").check();
        await page.getByLabel("Согласен на обработку персональных данных").check();
        await page.getByRole("button", { name: "Оформить заказ" }).click();

        await expect(page.getByRole("heading", { name: /Заказ № \d+ оформлен/ })).toBeVisible();
        await expect(page.getByRole("link", { name: "Корзина" })).toBeVisible();
    });

    for (const width of [1920, 768, 375]) {
        test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await addFirstProductFromCatalog(page);
            await page.goto("/checkout");
            await expect(page.getByRole("button", { name: "Оформить заказ" })).toBeVisible();

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(overflow).toBe(false);
        });
    }
});
