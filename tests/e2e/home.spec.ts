import { expect, test } from "@playwright/test";

test("главная страница отвечает 200", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
});
