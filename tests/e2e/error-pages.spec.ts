import { expect, test, type Page } from "@playwright/test";

function readRobotsDirectives(page: Page) {
    return page
        .locator('meta[name="robots"]')
        .evaluateAll((tags) =>
            tags.flatMap((tag) =>
                (tag.getAttribute("content") ?? "").toLowerCase().split(/[,\s]+/),
            ),
        );
}

test.describe("страница 404", () => {
    test("неизвестный маршрут возвращает 404 и безопасную навигацию", async ({ page }) => {
        const response = await page.goto("/this-route-does-not-exist");

        expect(response?.status()).toBe(404);
        await expect(
            page.getByRole("heading", { level: 1, name: "Страница не найдена" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "На главную", exact: true })).toHaveAttribute(
            "href",
            "/",
        );
        await expect(page.getByRole("link", { name: "Каталог матрасов" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
        const robotsDirectives = await readRobotsDirectives(page);
        expect(robotsDirectives).toContain("noindex");
        expect(robotsDirectives).not.toContain("index");
        await expect(page.getByRole("banner")).toBeVisible();
        await expect(page.getByRole("contentinfo")).toBeVisible();

        const homeLink = page.getByRole("link", { name: "На главную", exact: true });
        await homeLink.focus();
        await expect(homeLink).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL("/");
    });

    test("переход с клавиатуры не переносит noindex в каталог", async ({ page }) => {
        await page.goto("/this-route-does-not-exist");

        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "К содержимому" })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("main")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "На главную", exact: true })).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "Каталог матрасов" })).toBeFocused();
        await page.keyboard.press("Enter");

        await expect(page).toHaveURL("/catalog/mattresses");
        await expect(page.getByRole("heading", { name: "Матрасы", level: 1 })).toBeVisible();
        await expect.poll(() => readRobotsDirectives(page)).not.toContain("noindex");
    });

    for (const width of [1920, 768, 375]) {
        test(`не переполняет viewport шириной ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto("/this-route-does-not-exist");

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );

            expect(overflow).toBeLessThanOrEqual(1);
        });
    }
});
