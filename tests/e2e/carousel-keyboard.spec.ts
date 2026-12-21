import { expect, test, type Locator, type Page } from "@playwright/test";

async function scrollToEdge(page: Page, list: Locator, arrow: Locator, direction: -1 | 1) {
    const distance = () =>
        list.evaluate(
            (element, step) =>
                step === 1
                    ? element.scrollWidth - element.clientWidth - element.scrollLeft
                    : element.scrollLeft,
            direction,
        );

    await expect(arrow).toBeFocused();
    for (let step = 0; step < 12 && (await distance()) > 1; step++) {
        const remaining = await distance();
        await page.keyboard.press(step % 2 ? "Space" : "Enter");
        await expect.poll(distance).toBeLessThan(remaining);
    }

    await expect.poll(distance).toBeLessThanOrEqual(1);
    await expect(arrow).toBeDisabled();
    await expect(arrow).toBeFocused();
    await expect(arrow).toHaveCSS("outline-style", "solid");
    const atEdge = await distance();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await expect.poll(distance).toBe(atEdge);
}

test.use({
    viewport: { width: 375, height: 900 },
    reducedMotion: "reduce",
});

for (const { path, name } of [
    { path: "/", name: "Хиты продаж" },
    { path: "/", name: "Новинки" },
    { path: "/cart", name: "Рекомендуемые товары" },
]) {
    test(`карусель «${name}» сохраняет фокус на обоих краях`, async ({ page }) => {
        await page.goto(path);
        const region = page.getByRole("region", { name, exact: true });
        const list = region.getByRole("list", { name, exact: true });
        const next = region.getByRole("button", { name: /вперёд$/ });
        const previous = region.getByRole("button", { name: /назад$/ });

        await expect(list).toHaveCSS("scroll-behavior", "auto");
        await expect(previous).toBeDisabled();
        await expect(previous).toHaveAttribute("tabindex", "-1");
        await expect(next).toBeEnabled();
        await next.focus();
        await scrollToEdge(page, list, next, 1);

        await page.keyboard.press("Shift+Tab");
        await expect(previous).toBeFocused();
        await scrollToEdge(page, list, previous, -1);

        await page.keyboard.press("Tab");
        await expect(next).toBeFocused();
    });
}
