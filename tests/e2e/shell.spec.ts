import { expect, test } from "@playwright/test";

test.describe("Оболочка сайта", () => {
    test("шапка, футер и skip-link отображаются на главной", async ({ page }) => {
        const response = await page.goto("/");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("banner")).toBeVisible();
        await expect(page.getByRole("contentinfo")).toBeVisible();
        await expect(page.getByRole("link", { name: "Velsa — на главную" }).first()).toBeVisible();
        await expect(page.getByRole("link", { name: "Доставка и оплата" }).first()).toBeVisible();
        for (const landmark of ["main", "contentinfo"] as const) {
            const policy = page
                .getByRole(landmark)
                .getByRole("link", { name: /Политика конфиденциальности/ });
            await expect(policy).toBeVisible();
            await expect(policy).toHaveAttribute("href", "/privacy");
        }
        await expect(page.getByRole("link", { name: "К содержимому" })).toBeAttached();
    });

    test("шапка Full HD сохраняет высоту и отступ поиска по макету", async ({ page }) => {
        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.goto("/");
        await page.evaluate(() => document.fonts.ready);

        const banner = page.getByRole("banner");
        const [header, catalog, search] = await Promise.all([
            banner.boundingBox(),
            banner.getByRole("button", { name: "Каталог" }).boundingBox(),
            banner.getByRole("search").boundingBox(),
        ]);
        if (!header || !catalog || !search) throw new Error("Не видны элементы шапки");

        // Full HD, Figma 1817:38326: две полосы 44 и 104 px, затем разделитель.
        expect.soft(header.height).toBeCloseTo(149, 0);
        expect.soft(search.y + search.height / 2 - header.y).toBeCloseTo(96, 0);
        expect.soft(search.x - catalog.x - catalog.width).toBeCloseTo(12, 0);
    });

    test("skip-link переводит фокус к содержимому", async ({ page }) => {
        await page.goto("/");

        await page.keyboard.press("Tab");

        const skipLink = page.getByRole("link", { name: "К содержимому" });
        await expect(skipLink).toBeFocused();

        await page.keyboard.press("Enter");

        await expect(page.locator("#main")).toBeFocused();
    });

    test("меню каталога раскрывается и ведёт на страницу категории", async ({ page }) => {
        await page.goto("/");

        const button = page.getByRole("button", { name: "Каталог" });
        await expect(button).toHaveAttribute("aria-expanded", "false");

        await button.click();

        await expect(button).toHaveAttribute("aria-expanded", "true");
        const category = page
            .getByRole("banner")
            .getByRole("link", { name: "Матрасы", exact: true });
        await expect(category).toHaveAttribute("href", "/catalog/mattresses");

        await category.click();

        await expect(page).toHaveURL(/\/catalog\/mattresses$/);
    });

    test("закрывает меню каталога по Escape", async ({ page }) => {
        await page.goto("/");

        const button = page.getByRole("button", { name: "Каталог" });
        await button.click();
        await page.keyboard.press("Tab");
        await expect(
            page.getByRole("banner").getByRole("link", { name: "Матрасы", exact: true }),
        ).toBeFocused();
        await page.keyboard.press("Escape");

        await expect(button).toHaveAttribute("aria-expanded", "false");
        await expect(button).toBeFocused();
    });

    test("Tab из каталога закрывает меню, а Escape не отнимает фокус у поиска", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1920, height: 900 });
        await page.goto("/");

        const banner = page.getByRole("banner");
        const button = banner.getByRole("button", { name: "Каталог" });
        await button.focus();
        await page.keyboard.press("Enter");
        for (const name of ["Матрасы", "Топперы и матрасы", "Подушки", "Смотреть весь каталог"]) {
            await page.keyboard.press("Tab");
            await expect(banner.getByRole("link", { name, exact: true })).toBeFocused();
            await expect(button).toHaveAttribute("aria-expanded", "true");
        }
        await page.keyboard.press("Tab");
        const search = banner.getByRole("combobox", { name: "Поиск по сайту" });
        await expect(search).toBeFocused();
        await expect(button).toHaveAttribute("aria-expanded", "false");

        const suggestions = banner.getByRole("listbox");
        await expect(suggestions).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(search).toBeFocused();
        await expect(suggestions).toHaveCount(0);
    });

    test("поиск отправляет запрос на /search", async ({ page }) => {
        await page.goto("/");

        const search = page.getByRole("search").first();
        await search.getByRole("combobox", { name: "Поиск по сайту" }).fill("матрас");
        await search.getByRole("button", { name: "Найти" }).click();

        await expect(page).toHaveURL(/\/search\?q=%D0%BC%D0%B0%D1%82%D1%80%D0%B0%D1%81$/);
    });
});

for (const [width, height, gutter] of [
    [768, 85, 36],
    [375, 57, 16],
] as const) {
    test(`шапка на ${width} px выравнивает логотип и меню по макету`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/");

        const banner = page.getByRole("banner");
        const [header, logo, menu] = await Promise.all([
            banner.boundingBox(),
            banner.getByRole("link", { name: "Velsa — на главную" }).boundingBox(),
            banner.getByRole("button", { name: "Меню" }).boundingBox(),
        ]);
        if (!header || !logo || !menu) throw new Error("Не видны элементы компактной шапки");

        expect.soft(header.height).toBe(height);
        expect.soft(logo.x).toBe(gutter);
        expect.soft(width - menu.x - menu.width).toBe(gutter);
    });
}

test.describe("Мобильная оболочка", () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test("меню открывается, держит фокус и закрывается по Escape", async ({ page }) => {
        await page.goto("/");

        const button = page.getByRole("button", { name: "Меню" });
        await expect(button).toHaveAttribute("aria-expanded", "false");

        await button.click();

        const dialog = page.getByRole("dialog", { name: "Меню" });
        await expect(dialog).toBeVisible();
        await expect(button).toHaveAttribute("aria-expanded", "true");
        await expect(dialog.getByRole("combobox", { name: "Поиск по сайту" })).toBeVisible();
        await expect(dialog.getByRole("link", { name: "Вход или регистрация" })).toBeVisible();

        await page.keyboard.press("Escape");

        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(button).toBeFocused();
    });

    test("аккордеон футера раскрывает раздел", async ({ page }) => {
        await page.goto("/");

        const button = page.getByRole("button", { name: "Покупателям" });
        await button.scrollIntoViewIfNeeded();
        await expect(button).toHaveAttribute("aria-expanded", "false");

        await button.click();

        await expect(button).toHaveAttribute("aria-expanded", "true");
        await expect(page.getByRole("link", { name: "Гарантия" })).toBeVisible();
    });
});

for (const width of [1920, 768, 375]) {
    test(`нет горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/");

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });
}
