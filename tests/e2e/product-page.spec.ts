import { expect, test } from "@playwright/test";

test.describe("Страница товара", () => {
    test("показывает товар, цену, размеры и крошки", async ({ page }) => {
        const response = await page.goto("/product/velsa-classic");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1, name: "Вельса Классик" })).toBeVisible();
        await expect(page.getByText("Характеристики")).toBeVisible();
        await expect(page.locator("#main").getByText("Доставка и оплата")).toBeVisible();
        await expect(page.getByRole("link", { name: "Вельса Классик" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        await expect(page.getByRole("link", { name: "Пружинные" })).toHaveAttribute(
            "href",
            "/catalog/spring-mattresses",
        );
    });

    test("размещает один доступный блок помощи в нужной части карточки", async ({ page }) => {
        await page.goto("/product/velsa-classic");
        const helpCard = page.getByRole("complementary", {
            name: "Контакты для консультации по матрасу",
        });
        const help = helpCard.getByRole("heading", { name: "Нужна помощь в выборе матраса?" });
        const description = helpCard.locator("p");
        const terms = page.getByText(/^Чтобы заказать товар, оформите заявку/);

        for (const width of [360, 375, 768, 1024, 1366, 1440, 1920]) {
            await page.setViewportSize({ width, height: 980 });
            await expect(help, `Ширина ${width}`).toHaveCount(1);
            await expect(help).toBeVisible();
            const helpTop = await help.evaluate((element) => element.getBoundingClientRect().top);
            const termsY = await terms.evaluate((element) => {
                const { top, bottom } = element.getBoundingClientRect();
                return { top, bottom };
            });
            if (width < 768) {
                expect(helpTop, `Ширина ${width}`).toBeGreaterThan(termsY.bottom);
                await expect(help).toHaveCSS("font-size", "14px");
                await expect(help).toHaveCSS("font-weight", "500");
                await expect(description).toHaveCSS("font-size", "12px");
                await expect(description).toHaveCSS("font-weight", "400");
            } else {
                expect(helpTop, `Ширина ${width}`).toBeLessThan(termsY.top);
                await expect(help).toHaveCSS("font-size", "16px");
                await expect(help).toHaveCSS("font-weight", "600");
                await expect(description).toHaveCSS("font-size", "14px");
                await expect(description).toHaveCSS("font-weight", "400");
            }
            const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
            expect(docWidth, `Ширина ${width}`).toBe(width);
        }
    });

    test("размещает покупку и консультацию по макету на семи ширинах", async ({ page }) => {
        await page.goto("/product/velsa-classic");
        const product = page.getByRole("main");
        const buy = product.getByRole("button", { name: "В корзину", exact: true }).first();
        const consultation = product.getByRole("link", { name: "Консультация", exact: true });

        await expect(buy).toHaveAttribute("data-variant", "primary");
        await expect(buy).toBeEnabled();
        await expect(consultation).toHaveAttribute("href", "#consultation");

        for (const width of [360, 375, 768, 1024, 1366, 1440, 1920]) {
            await test.step(`Ширина ${width} px`, async () => {
                await page.setViewportSize({ width, height: 980 });
                await expect(buy).toBeVisible();
                await expect(consultation).toBeVisible();
                const buyRect = (await buy.boundingBox())!;
                const consultationRect = (await consultation.boundingBox())!;

                expect(buyRect.height).toBeGreaterThanOrEqual(44);
                expect(consultationRect.height).toBeGreaterThanOrEqual(44);

                if (width < 1920) {
                    expect(consultationRect.y).toBeGreaterThanOrEqual(buyRect.y + buyRect.height);
                    expect(consultationRect.x).toBeCloseTo(buyRect.x, 0);
                    expect(consultationRect.width).toBeCloseTo(buyRect.width, 0);
                } else {
                    expect(consultationRect.y).toBeCloseTo(buyRect.y, 0);
                    expect(consultationRect.x).toBeGreaterThanOrEqual(buyRect.x + buyRect.width);
                }

                expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            });
        }
    });

    test("показывает слои матраса и документы товара", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        await expect(page.getByRole("heading", { name: "Слои матраса" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Пена" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Файлы и документы" })).toBeVisible();
        await expect(page.getByRole("link", { name: /Состав матраса/ })).toHaveAttribute(
            "href",
            "/documents/velsa-classic-composition.txt",
        );
    });

    test("не показывает пустые секции материалов", async ({ page }) => {
        await page.goto("/product/velsa-comfort");

        await expect(page.getByRole("heading", { name: "Слои матраса" })).toHaveCount(0);
        await expect(page.getByRole("heading", { name: "Файлы и документы" })).toHaveCount(0);
    });

    test("переход из каталога открывает карточку товара", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await page.getByRole("link", { name: "Вельса Классик" }).first().click();

        await expect(page).toHaveURL(/\/product\/velsa-classic$/);
        await expect(page.getByRole("heading", { level: 1, name: "Вельса Классик" })).toBeVisible();
    });

    test("добавление в корзину обновляет счётчик в шапке", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        await page.getByLabel("Размеры").selectOption({ index: 1 });
        await page.getByRole("button", { name: "В корзину" }).first().click();

        await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
        await expect(page.getByRole("status").filter({ hasText: "Товар добавлен" })).toBeVisible();
    });

    test("страница содержит метаданные и структурированные данные", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        await expect(page).toHaveTitle(/Вельса Классик/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            /\/product\/velsa-classic$/,
        );

        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain('"@type":"Product"');
        expect(jsonLd).toContain('"priceCurrency":"RUB"');
    });

    test("миниатюра переключает основное изображение клавишей Space", async ({ page }) => {
        await page.goto("/product/velsa-classic");

        const thumbnails = page
            .getByRole("group", { name: "Выбор изображения" })
            .getByRole("button");
        const secondThumbnail = thumbnails.nth(1);
        const imageAlt = await secondThumbnail.locator("img").getAttribute("alt");
        await expect(secondThumbnail).toHaveAccessibleName(/^Показать изображение 2 из /);

        expect(imageAlt).toBeTruthy();
        await secondThumbnail.focus();
        await page.keyboard.press("Space");

        await expect(secondThumbnail).toHaveAttribute("aria-pressed", "true");
        await expect(
            page.getByRole("group", { name: `Основное изображение: ${imageAlt}` }),
        ).toBeVisible();
    });

    test.describe("Адаптивная галерея", () => {
        test.use({ hasTouch: true });

        test("сохраняет геометрию планшетного кадра на границах", async ({ page }) => {
            await page.goto("/product/velsa-classic");
            const media = page.getByRole("group", { name: /^Основное изображение:/ });
            const variants = [
                { width: 375, ratio: "343 / 232" },
                { width: 767, ratio: "343 / 232" },
                { width: 768, ratio: "696 / 470" },
                { width: 769, ratio: "696 / 470" },
                { width: 1023, ratio: "696 / 470" },
                { width: 1024, ratio: "16 / 9" },
                { width: 1366, ratio: "16 / 9" },
                { width: 1440, ratio: "703 / 474" },
                { width: 1920, ratio: "703 / 474" },
            ];

            for (const { width, ratio } of variants) {
                await page.setViewportSize({ width, height: 1000 });
                await expect(media, `Пропорция кадра при ${width} px`).toHaveCSS(
                    "aspect-ratio",
                    ratio,
                );
                const box = await media.boundingBox();
                expect(box, `Видимый кадр при ${width} px`).not.toBeNull();
                if (!box) throw new Error("Нет измеримой области фото");
                expect(box.x).toBeGreaterThanOrEqual(0);
                expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
                if (width >= 768 && width < 1024) {
                    expect(box.x).toBeCloseTo(36, 1);
                    expect(box.width).toBeCloseTo(width - 72, 1);
                    expect(box.height).toBeCloseTo(((width - 72) * 470) / 696, 1);
                }
                if (width === 768) {
                    const next = page
                        .getByRole("group", { name: "Выбор изображения" })
                        .getByRole("button")
                        .nth(1);
                    await next.focus();
                    await page.keyboard.press("Enter");
                    await expect(next).toBeFocused();
                    await expect(next).toHaveAttribute("aria-pressed", "true");
                    const updated = await media.boundingBox();
                    expect(updated?.width).toBeCloseTo(box.width, 1);
                    expect(updated?.height).toBeCloseTo(box.height, 1);
                }
                await expect
                    .poll(() =>
                        page.evaluate(() => {
                            const root = document.documentElement;
                            return root.scrollWidth - root.clientWidth;
                        }),
                    )
                    .toBeLessThanOrEqual(1);
            }
        });

        test("сохраняет выбор фотографии и меняет размещение навигации на семи ширинах", async ({
            page,
        }) => {
            await page.setViewportSize({ width: 360, height: 980 });
            await page.goto("/product/velsa-classic");
            const navigation = page.getByRole("group", { name: "Выбор изображения" });
            const media = page.getByRole("group", { name: /^Основное изображение:/ });
            const controls = navigation.getByRole("button");
            const first = controls.first();
            const second = controls.nth(1);
            const secondAlt = await second.locator("img").getAttribute("alt");
            const firstAlt = await first.locator("img").getAttribute("alt");
            const originalSrc = await media.getByRole("img").getAttribute("src");
            expect(originalSrc).toBeTruthy();
            expect(await controls.count()).toBeGreaterThan(1);
            await second.focus();
            await page.keyboard.press("Enter");
            await expect(second).toBeFocused();
            await expect(second).toHaveAttribute("aria-pressed", "true");
            await expect(media).toHaveAccessibleName(`Основное изображение: ${secondAlt}`);
            await expect(media.getByRole("img")).not.toHaveAttribute("src", originalSrc ?? "");
            await expect(second).toHaveCSS("outline-style", "solid");
            await first.tap();
            await expect(first).toHaveAttribute("aria-pressed", "true");
            await expect(media).toHaveAccessibleName(`Основное изображение: ${firstAlt}`);
            await second.focus();
            await page.keyboard.press("Space");
            await expect(second).toBeFocused();

            for (const width of [360, 375, 768, 1024, 1366, 1440, 1920]) {
                await page.setViewportSize({ width, height: 980 });
                await expect(navigation, `Ширина ${width}`).toHaveCount(1);
                await expect(navigation.locator('button[aria-pressed="true"]')).toHaveCount(1);
                await expect(second).toHaveAttribute("aria-pressed", "true");
                await expect(media).toHaveAccessibleName(`Основное изображение: ${secondAlt}`);
                const mainBox = (await media.boundingBox())!;
                const navBox = (await navigation.boundingBox())!;
                const firstBox = (await first.boundingBox())!;
                const secondBox = (await second.boundingBox())!;

                if (width < 768) {
                    await expect(first.locator("img")).toBeHidden();
                    await expect(navigation).toHaveCSS("justify-content", "center");
                    expect(firstBox.width).toBeGreaterThanOrEqual(24);
                    expect(firstBox.height).toBeGreaterThanOrEqual(44);
                    expect(firstBox.x + firstBox.width).toBeLessThanOrEqual(secondBox.x);
                    const dot = await first.evaluate((element) => {
                        const style = getComputedStyle(element, "::after");
                        return { content: style.content, width: style.width };
                    });
                    expect(dot).toEqual({ content: '""', width: "6px" });
                } else {
                    await expect(first.locator("img")).toBeVisible();
                }
                if (width >= 1440) {
                    expect(navBox.x + navBox.width).toBeLessThan(mainBox.x);
                    expect(firstBox.y + firstBox.height).toBeLessThan(secondBox.y);
                } else {
                    expect(navBox.y).toBeGreaterThanOrEqual(mainBox.y + mainBox.height - 1);
                    expect(firstBox.x).toBeLessThan(secondBox.x);
                }
                const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
                expect(docWidth, `Ширина ${width}`).toBe(width);
            }
        });
    });

    test("несуществующий товар отдаёт 404", async ({ page }) => {
        const response = await page.goto("/product/unknown-product");

        expect(response?.status()).toBe(404);
    });

    test("товар без остатка показывает недоступность и не покупается", async ({ page }) => {
        await page.goto("/product/velsa-premium");

        await expect(page.locator("#main").getByText("Нет в наличии").first()).toBeVisible();
        const button = page.getByRole("button", { name: "Нет в наличии" }).first();
        await expect(button).toBeDisabled();

        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain('"availability":"https://schema.org/OutOfStock"');
    });

    test("товар под заказ оформляется как предзаказ", async ({ page }) => {
        await page.goto("/product/velsa-comfort");

        await expect(page.locator("#main").getByText("Под заказ").first()).toBeVisible();
        await expect(page.getByText(/Менеджер уточнит сроки/).first()).toBeVisible();

        await page.getByRole("button", { name: "Оформить предзаказ" }).first().click();

        await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
    });

    test("карточка товара без остатка не добавляет его в корзину", async ({ page }) => {
        await page.goto("/catalog/spring-mattresses");

        const card = page.locator("article").filter({ hasText: "Вельса Премиум" }).first();
        await expect(card.getByText("Нет в наличии", { exact: true }).first()).toBeVisible();
        await expect(card.getByRole("button", { name: "Нет в наличии" })).toBeDisabled();
    });
});

for (const width of [1920, 768, 375]) {
    test(`страница товара без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/product/velsa-classic");

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });

    test(`состояния наличия без горизонтальной прокрутки на ширине ${width}px`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 1000 });

        for (const slug of ["velsa-comfort", "velsa-premium"]) {
            await page.goto(`/product/${slug}`);
            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            );

            expect(overflow).toBeLessThanOrEqual(1);
        }
    });
}
