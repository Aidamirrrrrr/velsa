import { test, expect } from "@playwright/test";
for (const width of [1920, 768, 375, 360]) {
    test("Сравнение: выбор с карточки и товара, размер и очистка на " + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/catalog/mattresses");
        const card = page
            .getByRole("article")
            .filter({ has: page.getByRole("link", { name: "Вельса Классик", exact: true }) });
        const compare = card.getByRole("button", { name: "Добавить в сравнение" });
        await expect(compare).toBeEnabled();
        await compare.press("Enter");
        await expect(
            page.getByRole("banner").getByRole("link", { name: "Сравнение, товаров: 1" }),
        ).toBeVisible();
        await page.goto("/product/velsa-night");
        await page
            .getByRole("button", { name: "Добавить в сравнение", exact: true })
            .first()
            .click();
        await page
            .getByRole("banner")
            .getByRole("link", { name: "Сравнение, товаров: 2" })
            .press("Enter");
        const table = page.getByRole("table", { name: "Сравнение выбранных товаров" });
        await expect(table.getByRole("link", { name: "Вельса Ночь" })).toBeVisible();
        await expect(table.getByRole("link", { name: "Вельса Классик" })).toBeVisible();
        await expect(table.getByRole("rowheader", { name: "Жёсткость" })).toBeVisible();
        const row = table.getByRole("row").filter({ hasText: "Цена" });
        const before = await row.innerText();
        await page.getByLabel("Размер для сравнения").selectOption("160×200");
        await expect.poll(() => row.innerText()).not.toBe(before);
        await expect
            .poll(() =>
                page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
            )
            .toBeLessThanOrEqual(1);
        if (!process.env.CI && process.env.VELSA_LOCAL_CAPTURES === "1" && width === 768) {
            await expect(page.locator("#comparison-feedback")).toHaveCount(0, { timeout: 8000 });
            await page.getByRole("main").screenshot({
                path: test.info().outputPath("comparison-candidate.jpg"),
                type: "jpeg",
                animations: "disabled",
                quality: 80,
                style: "nextjs-portal{display:none}",
            });
        }
        await table.getByRole("button", { name: "Убрать из сравнения: Вельса Ночь" }).click();
        await expect(table.getByRole("link", { name: "Вельса Ночь" })).toHaveCount(0);
        await page.reload();
        await expect(table.getByRole("link", { name: "Вельса Классик" })).toBeVisible();
        await page.getByRole("button", { name: "Очистить сравнение" }).click();
        await expect(page.getByText("Список сравнения пуст")).toBeVisible();
        await expect(
            page.getByRole("main").getByRole("link", { name: "Перейти в каталог" }),
        ).toBeVisible();
    });
}
test("Лимит, удалённая модель и восстановление после повреждённого списка", async ({ page }) => {
    await page.goto("/compare");
    await page.evaluate(() => localStorage.setItem("velsa-compare", "{"));
    await page.reload();
    await expect(page.getByText("Список сравнения пуст")).toBeVisible();
    await page.evaluate(() =>
        localStorage.setItem(
            "velsa-compare",
            JSON.stringify(["missing1", "missing2", "missing3", "missing4"]),
        ),
    );
    await page.goto("/product/velsa-night");
    await page.getByRole("button", { name: "Добавить в сравнение", exact: true }).first().click();
    await expect(page.getByText(/Можно сравнить не больше четырёх товаров/)).toBeVisible();
    await page.getByRole("banner").getByRole("link", { name: "Сравнение, товаров: 4" }).click();
    await expect(page.getByRole("button", { name: "Убрать недоступные товары" })).toBeVisible();
    await page.getByRole("button", { name: "Убрать недоступные товары" }).click();
    await expect(page.getByText("Список сравнения пуст")).toBeVisible();
});
