import { expect, test, type Page } from "@playwright/test";

const frames = [
    { width: 1920, columns: 4, card: 420, gap: 30, row: 60, control: 40 },
    { width: 768, columns: 2, card: 336, gap: 24, row: 48, control: 40 },
    { width: 375, columns: 2, card: 164, gap: 15, row: 16, control: 32 },
];

async function expectNoOverflow(page: Page) {
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(1);
}

for (const path of [
    "/catalog/mattresses",
    "/catalog/spring-mattresses",
    "/product/velsa-classic",
]) {
    test(`адаптивная выдача: ${path}`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator("next-route-announcer")).toBeAttached();
        const related = path.startsWith("/product/");
        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(related ? 4 : path.endsWith("/mattresses") ? 20 : 5);

        for (const { width, columns, card, gap, row, control } of frames) {
            await page.setViewportSize({ width, height: 1000 });
            await expect(cards.first()).toHaveAttribute(
                "data-size",
                width < 768 ? "small" : "normal",
            );
            await expectNoOverflow(page);
            if (width === 375) {
                await expect(cards.first().getByRole("link")).toHaveCSS("font-size", "14px");
            }
            const boxes = await cards.evaluateAll((items) =>
                items.map((item) => {
                    const { x, y, width, right, bottom } = item.getBoundingClientRect();
                    return { x, y, width, right, bottom };
                }),
            );
            const firstRow = boxes.slice(0, columns);
            for (const [index, box] of firstRow.entries()) {
                expect(box.width).toBeCloseTo(card, 0);
                expect(box.y).toBe(firstRow[0].y);
                expect(box.x).toBeCloseTo(firstRow[0].x + index * (card + gap), 0);
            }
            expect(firstRow[columns - 1].right + firstRow[0].x).toBeCloseTo(width, 0);

            if (related) {
                const picker = page.getByRole("combobox", { name: "Размеры", exact: true });
                await expect(picker).toHaveCSS("height", width === 375 ? "24px" : "28px");
                const chevronWidth = await picker.evaluate(
                    (select) => select.nextElementSibling?.getBoundingClientRect().width,
                );
                expect(chevronWidth).toBe(width === 375 ? 16 : 24);
                const chipWidth = await picker.evaluate((select) =>
                    parseFloat(getComputedStyle(select.parentElement!, "::before").width),
                );
                expect(chipWidth).toBeGreaterThanOrEqual(width === 375 ? 67 : 85);
                expect(boxes[boxes.length - 1].y).toBe(firstRow[0].y);
                const row = page.getByRole("list", { name: "Похожие товары" });
                const rowWidth = await row.evaluate((list) => list.scrollWidth);
                expect(rowWidth).toBeCloseTo(boxes.length * (card + gap) - gap, 0);
                const next = page.getByRole("button", {
                    name: "Прокрутить «Похожие товары» вперёд",
                });
                await expect(next).toHaveCSS("width", `${control}px`);
                if (columns === 4) await expect(next).toBeDisabled();
                else await expect(next).toBeEnabled();
            } else {
                const bottom = Math.max(...firstRow.map((box) => box.bottom));
                expect(boxes[columns].y - bottom).toBeCloseTo(row, 0);
                const tabs = page.getByRole("navigation", { name: "Подкатегории" });
                const tops = await tabs
                    .getByRole("link")
                    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().top));
                expect(new Set(tops).size).toBe(1);
                await expect(tabs.locator('[aria-current="page"]')).toHaveAttribute("href", path);
                for (const label of ["По популярности", "Все фильтры"]) {
                    const trigger = page.locator("summary").filter({ hasText: label });
                    await expect(trigger).toHaveAccessibleName(label);
                    await expect(trigger).toHaveCSS("height", `${control}px`);
                    if (width <= 768) await expect(trigger).toHaveCSS("width", `${control}px`);
                }
            }
        }

        for (const width of [1440, 1366, 1024, 360]) {
            await page.setViewportSize({ width, height: 900 });
            await expect(cards.first()).toHaveAttribute(
                "data-size",
                width < 768 ? "small" : "normal",
            );
            await expectNoOverflow(page);
        }
    });
}

test("из подкатегории к похожим товарам: размер, избранное и навигация с клавиатуры", async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/catalog/mattresses");
    await page
        .getByRole("navigation", { name: "Подкатегории" })
        .getByRole("link", { name: "Пружинные", exact: true })
        .click();
    await expect(page).toHaveURL("/catalog/spring-mattresses");
    await expect(page.locator("next-route-announcer")).toBeAttached();
    const card = page.getByRole("article").filter({ hasText: "Вельса Классик" });
    const size = card.getByRole("combobox", { name: "Размер" });
    await size.selectOption({ index: 1 });
    const selected = await size.inputValue();
    await card.getByRole("button", { name: "Добавить в избранное" }).click();
    await page.setViewportSize({ width: 375, height: 900 });
    await expect(card).toHaveAttribute("data-size", "small");
    await expect(size).toHaveValue(selected);
    await expect(card.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
        "aria-pressed",
        "true",
    );
    await card.getByRole("link", { name: "Вельса Классик" }).click();

    const section = page.getByRole("region", { name: "Похожие товары" });
    const row = section.getByRole("list", { name: "Похожие товары" });
    const previous = section.getByRole("button", { name: /назад/ });
    const next = section.getByRole("button", { name: /вперёд/ });
    await expect(row).toHaveCSS("scroll-behavior", "auto");
    await expect(section.getByRole("link", { name: "Вельса Классик" })).toHaveCount(0);
    await expect(previous).toBeDisabled();
    await expect(next).toBeEnabled();
    await next.hover();
    await expect
        .poll(() =>
            next.evaluate((button) => {
                const style = getComputedStyle(button);
                return (
                    style.backgroundColor !== style.color &&
                    parseFloat(style.transitionDuration) < 0.001
                );
            }),
        )
        .toBe(true);
    await next.press("Enter");
    await expect(next).toBeDisabled();
    await expect(previous).toBeEnabled();
    await expect(previous).toBeFocused();
    expect(await previous.evaluate((button) => button.matches(":focus-visible"))).toBe(true);
    await expect(row.getByRole("article").last()).toBeInViewport();
    await page.keyboard.press("Space");
    await expect(previous).toBeDisabled();
    await expect(next).toBeFocused();
    expect(await next.evaluate((button) => button.matches(":focus-visible"))).toBe(true);
    await expect(row.getByRole("article").first()).toBeInViewport();
    await expectNoOverflow(page);
});

test("сортировка не закрывает фокус в форме и на карточке", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto("/catalog/mattresses");
    await expect(page.locator("next-route-announcer")).toBeAttached();
    const sort = page.locator("summary").filter({ hasText: "По популярности" });
    const filters = page.locator("summary").filter({ hasText: "Все фильтры" });
    const option = page.getByRole("link", { name: "Сначала новинки" });
    await sort.press("Space");
    await expect(option).toBeVisible();
    const menuBottom = await option.evaluate(
        (link) => link.getBoundingClientRect().bottom + scrollY,
    );
    const cardTop = await page
        .getByRole("article")
        .first()
        .evaluate((card) => card.getBoundingClientRect().top + scrollY);
    expect(menuBottom).toBeLessThanOrEqual(cardTop);
    await option.press("Tab");
    await expect(filters).toBeFocused();
    await page.keyboard.press("Space");
    await expect(option).toBeHidden();
    await page.keyboard.press("Tab");
    const price = page.getByLabel("Минимальная цена");
    await expect(price).toBeFocused();
    await price.click({ trial: true });
    await price.fill("-2");
    await price.press("Tab");
    const hint = page.getByText("Введите целую цену от 0 до 1 000 000 000 ₽.");
    await expect(hint).toBeVisible();
    await price.fill("20000");
    await expect(hint).toBeHidden();
    await expectNoOverflow(page);
});

test("единое оформление размеров сохраняет нативный выбор и клавиатуру", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto("/product/velsa-classic");
    await expect(page.locator("next-route-announcer")).toBeAttached();
    const purchase = page.getByRole("combobox", { name: "Размеры", exact: true });
    const related = page
        .getByRole("article")
        .first()
        .getByRole("combobox", { name: "Размер", exact: true });
    const styled = await page.evaluate(
        () =>
            CSS.supports("appearance", "base-select") && CSS.supports("selector(::picker(select))"),
    );
    for (const select of [purchase, related]) {
        const value = await select.evaluate(
            (element: HTMLSelectElement) => element.options[1].value,
        );
        await expect(select).toBeEnabled();
        if (styled) {
            await expect(select).toHaveCSS("appearance", "base-select");
            await select.press("Space");
            const option = select.locator("option").nth(1);
            await expect(option).toBeVisible();
            await expect(option).toHaveCSS("min-height", "46px");
            await page.keyboard.press("ArrowDown");
            await page.keyboard.press("Enter");
            await expect(select).toBeFocused();
        } else {
            await select.selectOption({ index: 1 });
        }
        await expect(select).toHaveValue(value);
    }
    await expectNoOverflow(page);
});

test.describe("без JavaScript", () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 900 } });

    test("обратный диапазон цен можно исправить с клавиатуры без потери значений", async ({
        page,
    }) => {
        await page.goto("/catalog/mattresses?sort=price-asc");
        await page.locator("summary").filter({ hasText: "Все фильтры" }).press("Enter");
        const min = page.getByLabel("Минимальная цена");
        const max = page.getByLabel("Максимальная цена");
        await min.fill("40000");
        await min.press("Tab");
        await expect(max).toBeFocused();
        await max.fill("10000");
        await max.press("Enter");
        const message = "Диапазон не применён. Минимальная цена не может быть выше максимальной.";
        await expect(page.getByText(message)).toBeVisible();
        await expect(min).toHaveValue("40000");
        await expect(max).toHaveValue("10000");
        await expect(min).toHaveAccessibleDescription(message);
        await expect(max).toHaveAttribute("aria-invalid", "true");
        await expect(page.getByRole("article")).toHaveCount(20);
        await expect(page.getByRole("link", { name: "Сбросить фильтры" })).toHaveAttribute(
            "href",
            "/catalog/mattresses?sort=price-asc",
        );
        await min.fill("5000");
        await min.press("Enter");
        await expect(page).toHaveURL(/minPrice=5000/);
        await expect(page.getByText(message)).toHaveCount(0);
        await expect(max).toHaveValue("10000");
        await expect(max).not.toHaveAttribute("aria-invalid", "true");
        await expectNoOverflow(page);
    });

    test("каталог отдаёт карточки, ссылки сортировки и GET-форму на сервере", async ({ page }) => {
        await page.goto("/catalog/mattresses");
        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(20);
        await expect(cards.first()).toContainText("₽");
        await expect(cards.first().getByRole("link")).toBeEnabled();
        await expect(
            cards.first().getByRole("button", { name: "Добавить в избранное" }),
        ).toBeDisabled();
        await expectNoOverflow(page);

        await page.locator("summary").filter({ hasText: "По популярности" }).press("Enter");
        await page.getByRole("link", { name: "Сначала дешевле" }).click();
        await page.locator("summary").filter({ hasText: "Все фильтры" }).press("Enter");
        await page.getByLabel("Минимальная цена").fill("20000");
        await page.getByRole("button", { name: "Применить фильтры" }).click();
        await expect(page).toHaveURL(/minPrice=20000/);
        await expect(page).toHaveURL(/sort=price-asc/);
        await expectNoOverflow(page);

        await cards.first().getByRole("link").click();
        await expect(page).toHaveURL(/\/product\//);
        const section = page.getByRole("region", { name: "Похожие товары" });
        await expect(section.getByRole("article").first()).toContainText("₽");
        await expectNoOverflow(page);
    });
});
