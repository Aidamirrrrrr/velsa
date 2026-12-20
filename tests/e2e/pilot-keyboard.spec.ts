import { expect, test, type Page } from "@playwright/test";

async function addSizes(page: Page, sizes: string[]) {
    await page.goto("/product/velsa-classic");
    for (const [index, size] of sizes.entries()) {
        await page.getByLabel("Размеры", { exact: true }).selectOption(size);
        await page.getByRole("button", { name: "В корзину", exact: true }).first().press("Enter");
        await expect(
            page.getByRole("link", { name: "Корзина, товаров: " + (index + 1) }),
        ).toBeVisible();
    }
}

async function skipToContent(page: Page) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "К содержимому" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
}

test("К содержимому: выбранный размер заказа не теряется и не заменяется всей корзиной", async ({
    page,
}) => {
    await addSizes(page, ["80×190", "160×200"]);
    await page.goto("/cart");
    await page.getByRole("checkbox", { name: /160×200/ }).press("Space");
    await page.getByRole("link", { name: "Перейти к оформлению" }).press("Enter");
    await expect(page).toHaveURL(/\/checkout#selected=/);
    const checkoutURL = page.url();
    await page.reload();
    const items = page.getByRole("list", { name: "Состав заказа" });
    await expect(items).toContainText("80×190");
    await skipToContent(page);
    await expect(page).toHaveURL(checkoutURL);
    await expect(items.getByRole("listitem")).toHaveCount(1);
    await expect(items).toContainText("80×190");
    await expect(items).not.toContainText("160×200");
    await expect(page.getByRole("button", { name: "Оформить заказ" })).toBeEnabled();
});

test("Оферта с клавиатуры: согласия на обработку данных недостаточно", async ({ page }) => {
    await addSizes(page, ["80×190"]);
    await page.goto("/checkout");
    const name = page.getByLabel("Имя*", { exact: true });
    const phone = page.getByLabel("Телефон*", { exact: true });
    const privacy = page.getByRole("checkbox", {
        name: /Согласен на обработку персональных данных/,
    });
    const offer = page.getByRole("checkbox", { name: /Принимаю условия публичной оферты/ });
    const submit = page.getByRole("button", { name: "Оформить заказ" });
    await expect(submit).toBeEnabled();

    await skipToContent(page);
    await expect(page).toHaveURL("/checkout");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Вернуться в корзину" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(name).toBeFocused();
    await page.keyboard.insertText("Тестовый покупатель");
    await page.keyboard.press("Tab");
    await expect(phone).toBeFocused();
    await page.keyboard.insertText("+7 900 000-00-03");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Комментарий к заказу")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(privacy).toBeFocused();
    await expect(privacy).not.toBeChecked();
    await page.keyboard.press("Space");
    await expect(privacy).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(
        page.getByRole("main").getByRole("link", { name: /^Политика конфиденциальности/ }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(offer).toBeFocused();
    await expect(offer).not.toBeChecked();
    await page.keyboard.press("Tab");
    await expect(
        page.getByRole("main").getByRole("link", { name: "Публичная оферта" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(submit).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(offer).toHaveAttribute("aria-invalid", "true");
    await expect(offer).toHaveAccessibleDescription(
        "Для оформления примите условия публичной оферты.",
    );
    await expect(privacy).toBeChecked();
    await expect(name).toHaveValue("Тестовый покупатель");
    await expect(page.getByRole("list", { name: "Состав заказа" })).toContainText("80×190");
    await expect(page.getByRole("heading", { name: /Заказ № \d+ оформлен/ })).toHaveCount(0);
});

test.describe("Без JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("К содержимому: обычный якорь ведёт к основному разделу", async ({ page }) => {
        await page.goto("/catalog/mattresses");
        await skipToContent(page);
        await expect(page).toHaveURL("/catalog/mattresses#main");
    });
});
