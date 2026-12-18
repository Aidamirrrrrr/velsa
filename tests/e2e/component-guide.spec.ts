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
