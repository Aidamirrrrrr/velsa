import { expect, test } from "@playwright/test";

test.describe("Подсказки поиска", () => {
    test("показывает ограниченный список и открывает товар мышью", async ({ page }) => {
        await page.goto("/");
        const search = page.getByRole("search").first();
        const input = search.getByRole("combobox", { name: "Поиск по сайту" });
        await input.fill("Вельса");

        const option = search.getByRole("option", { name: "Вельса Классик", exact: true });
        await expect(option).toBeVisible();
        await expect(search.getByRole("option")).toHaveCount(5);
        await option.click();
        await expect(page).toHaveURL(/\/product\/velsa-classic$/);
    });

    test("открывает активную подсказку клавиатурой", async ({ page }) => {
        await page.goto("/");
        const search = page.getByRole("search").first();
        const input = search.getByRole("combobox", {
            name: "Поиск по сайту",
        });
        await input.fill("Вельса Классик");
        await expect(
            search.getByRole("option", { name: "Вельса Классик", exact: true }),
        ).toBeVisible();
        await input.press("ArrowDown");
        await expect(input).toHaveAttribute("aria-activedescendant", /option-/);
        await input.press("Enter");
        await expect(page).toHaveURL(/\/product\/velsa-classic$/);
    });

    test("сохраняет GET fallback при Enter без выбора и показывает пустой статус", async ({
        page,
    }) => {
        await page.goto("/");
        const input = page.getByRole("search").first().getByRole("combobox", {
            name: "Поиск по сайту",
        });
        await input.fill("Вельса Классик");
        await input.press("Enter");
        await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("Вельса Классик");
        await expect(
            page.getByRole("heading", { level: 1, name: "Результаты поиска" }),
        ).toBeVisible();

        await page.goto("/");
        const search = page.getByRole("search").first();
        await search.getByRole("combobox", { name: "Поиск по сайту" }).fill("текста нет 146");
        await expect(search.getByRole("status")).toHaveText("Подсказки не найдены");
    });
});

test.describe("Резервная форма без JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("отправляет GET-запрос на серверную страницу результатов", async ({ page }) => {
        await page.goto("/");
        const search = page.getByRole("search").first();
        await search.getByRole("combobox", { name: "Поиск по сайту" }).fill("Вельса Классик");
        await search.getByRole("button", { name: "Найти" }).click();

        const url = new URL(page.url());
        expect(url.pathname).toBe("/search");
        expect(url.searchParams.get("q")).toBe("Вельса Классик");
        await expect(
            page.getByRole("heading", { level: 1, name: "Результаты поиска" }),
        ).toBeVisible();
        await expect(
            page.getByRole("link", { name: "Вельса Классик", exact: true }),
        ).toHaveAttribute("href", "/product/velsa-classic");
    });
});

test("подсказки остаются в пределах viewport на desktop, tablet и mobile", async ({ page }) => {
    for (const viewport of [
        { width: 1920, height: 1080 },
        { width: 768, height: 1024 },
        { width: 375, height: 812 },
    ]) {
        await test.step(`${viewport.width}px`, async () => {
            await page.setViewportSize(viewport);
            await page.goto("/");

            let search = page.getByRole("search").first();
            if (viewport.width < 1024) {
                await page.getByRole("button", { name: "Меню" }).click();
                search = page.getByRole("dialog", { name: "Меню" }).getByRole("search");
            }

            await search.getByRole("combobox", { name: "Поиск по сайту" }).fill("Вельса Классик");
            const listbox = search.getByRole("listbox");
            await expect(listbox).toBeVisible();
            await expect(search.getByRole("option").first()).toBeVisible();

            const bounds = await listbox.boundingBox();
            if (!bounds) {
                throw new Error("Список подсказок не имеет видимых границ.");
            }
            expect(bounds.x).toBeGreaterThanOrEqual(0);
            expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);

            const documentOverflow = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );
            expect(documentOverflow).toBeLessThanOrEqual(1);
        });
    }
});
