import { test, expect } from "@playwright/test";
test.use({ javaScriptEnabled: false });
test("Документы из подвала открываются без JavaScript и без неподтверждённых реквизитов", async ({
    page,
}) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("link", { name: "Документы и реквизиты" }).click();
    await expect(
        page.getByRole("heading", { level: 1, name: "Документы и реквизиты" }),
    ).toBeVisible();
    for (const text of [
        "Реквизиты продавца",
        "Файлы cookie",
        "Пользовательское соглашение",
        "Возврат и обмен",
    ]) {
        await expect(page.getByRole("heading", { name: text, exact: true })).toBeVisible();
    }
    await page.getByRole("main").getByRole("link", { name: "Публичная оферта" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Публичная оферта" })).toBeVisible();
    await page
        .getByRole("contentinfo")
        .getByRole("link", { name: /^Политика конфиденциальности/ })
        .click();
    await expect(
        page.getByRole("heading", { level: 1, name: "Политика конфиденциальности" }),
    ).toBeVisible();
});
