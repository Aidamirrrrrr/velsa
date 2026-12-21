import { test, expect } from "@playwright/test";
test("Доступность библиотеки с клавиатуры на узком экране", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/component-guide");
    const fields = page.getByRole("tab", { name: "Формы" });
    await fields.press("ArrowRight");
    const opener = page.getByRole("button", { name: "Открыть диалог" });
    await opener.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(1);
});

test("Аккордеон витрины открывает локальные примеры без JavaScript", async ({
    browser,
    baseURL,
}) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
    try {
        await page.setViewportSize({ width: 375, height: 800 });
        await page.goto("/component-guide");
        const accordion = page.getByRole("region", { name: "Аккордеон" });
        const section = accordion.locator("summary").filter({ hasText: "Каталог и карточка" });
        const product = accordion.getByRole("link", { name: "страница товара" });
        await expect(product).toHaveCount(0);
        await section.press("Enter");
        await expect(product).toHaveAttribute("href", "/product/velsa-classic");
        await accordion.locator("summary").filter({ hasText: "Карусель и корзина" }).press("Space");
        await expect(accordion.getByRole("link", { name: "рекомендациях корзины" })).toBeVisible();
        await expect(product).toHaveCount(0);
    } finally {
        await page.close();
    }
});

test("Примеры тегов переключаются и возвращают фокус после удаления", async ({ page }) => {
    await page.goto("/component-guide");
    const tags = page.getByRole("region", { name: "Теги" });
    const toggle = tags.getByRole("button", { name: "Переключаемая метка" });
    await expect(async () => {
        if ((await toggle.getAttribute("aria-pressed")) !== "false") {
            await toggle.press("Space");
        }
        await expect(toggle).toHaveAttribute("aria-pressed", "false", { timeout: 350 });
    }).toPass({ timeout: 5000 });
    await expect(tags.getByRole("link", { name: "Открыть каталог" })).toHaveAttribute(
        "href",
        "/catalog/mattresses",
    );
    await expect(tags.getByRole("button", { name: "Недоступная метка" })).toBeDisabled();
    const remove = tags.getByRole("button", { name: "Удалить: Удаляемая метка" });
    await remove.press("Enter");
    await expect(remove).toHaveCount(0);
    await expect(tags.getByRole("heading", { name: "Теги" })).toBeFocused();
    await tags.getByRole("button", { name: "Вернуть метку" }).press("Enter");
    await expect(remove).toBeVisible();
});
