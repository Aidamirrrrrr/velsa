import { test, expect } from "@playwright/test";

const frames = [
    ["home", "/"],
    ["category", "/catalog/mattresses"],
    ["subcategory", "/catalog/orthopedic-mattresses"],
    ["product", "/product/velsa-classic"],
    ["about", "/about"],
    ["partners", "/partners"],
    ["designers", "/designers"],
    ["delivery", "/delivery"],
    ["warranty", "/warranty"],
    ["privacy", "/privacy"],
    ["cart", "/cart"],
    ["checkout", "/checkout"],
    ["favorites", "/favorites"],
    ["offer", "/offer"],
    ["legal", "/legal"],
    ["components", "/component-guide"],
    ["comparison", "/compare"],
    ["login", "/login"],
    ["search", "/search?q=Вельса"],
] as const;
const widths = [1920, 1440, 1366, 1024, 768, 375, 360];
test.use({ reducedMotion: "reduce" });

for (const [name, path] of frames) {
    test("Адаптивная витрина: " + name, async ({ page }, info) => {
        test.setTimeout(75000);
        if (name === "favorites" || name === "checkout" || name === "cart") {
            await page.goto("/catalog/mattresses");
            const card = page.locator("article").filter({ hasText: "Вельса Классик" }).first();
            if (name === "favorites") {
                await card.getByRole("button", { name: "Добавить в избранное" }).click();
                await expect(
                    card.getByRole("button", { name: "Убрать из избранного" }),
                ).toHaveAttribute("aria-pressed", "true");
            } else {
                await card.getByRole("button", { name: "В корзину", exact: true }).click();
                await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
            }
        }
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        const heading = page.getByRole("main").getByRole("heading", { level: 1 });
        await expect(heading).toHaveCount(1);
        await expect(heading).toBeVisible();
        if (name === "favorites")
            await expect(page.getByRole("main").getByRole("article").first()).toBeVisible();
        if (name === "checkout")
            await expect(page.getByRole("list", { name: "Состав заказа" })).toBeVisible();
        if (name === "cart")
            await expect(page.getByRole("link", { name: "Перейти к оформлению" })).toBeVisible();
        for (const width of widths) {
            await page.setViewportSize({ width, height: width >= 1024 ? 1080 : 900 });
            await page.evaluate(async () => {
                await document.fonts.ready;
            });
            // WebKit/Blink могут применить медиазапросы на следующем кадре после resize.
            await expect
                .poll(
                    () =>
                        page.evaluate(() => {
                            const root = document.documentElement;
                            return root.scrollWidth - root.clientWidth;
                        }),
                    { message: name + " / " + width, timeout: 1500 },
                )
                .toBeLessThanOrEqual(1);
            await expect(heading).toBeVisible();
            const rect = await heading.boundingBox();
            expect(rect?.x ?? -1).toBeGreaterThanOrEqual(-1);
            expect(
                (rect?.x ?? width) + (rect?.width ?? 1),
                name + " / заголовок " + width,
            ).toBeLessThanOrEqual(width + 1);
            if (
                !process.env.CI &&
                process.env.VELSA_LOCAL_CAPTURES === "1" &&
                [1920, 768, 375].includes(width)
            ) {
                await page.evaluate(async () => {
                    for (const img of document.images) {
                        if (img.loading === "lazy" && !img.complete)
                            img.scrollIntoView({ behavior: "instant" });
                        await img.decode().catch(() => {});
                    }
                    window.scrollTo({ top: 0, behavior: "instant" });
                });
                await page.screenshot({
                    path: info.outputPath(name + "-" + width + ".jpg"),
                    fullPage: true,
                    animations: "disabled",
                    type: "jpeg",
                    quality: 78,
                });
            }
        }
    });
}
