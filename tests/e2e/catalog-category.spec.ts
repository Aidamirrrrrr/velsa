import { expect, test, type Page } from "@playwright/test";

async function openSorting(page: Page, currentLabel: string) {
    // Маршрутизатор добавляет область объявлений после монтирования. Если открыть
    // нативный details раньше, React увидит лишний атрибут open при гидратации.
    await expect(page.locator("next-route-announcer")).toBeAttached();
    await page.locator("summary").filter({ hasText: currentLabel }).click();
}

async function openFilters(page: Page) {
    await expect(page.locator("next-route-announcer")).toBeAttached();
    const trigger = page.locator("summary").filter({ hasText: "Все фильтры" });
    await expect(trigger).toHaveAccessibleName("Все фильтры");
    await expect(page.getByRole("form", { name: "Фильтры каталога" })).toBeHidden();
    await trigger.press("Enter");
    await expect(trigger).toBeFocused();
    await expect(page.getByRole("form", { name: "Фильтры каталога" })).toBeVisible();
}

test.describe("Страница категории", () => {
    test("показывает заголовок, товары, сортировку и SEO-блок", async ({ page }) => {
        const response = await page.goto("/catalog/mattresses");

        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1, name: "Матрасы" })).toBeVisible();
        await expect(page.getByText("22 товара")).toBeVisible();
        await expect(page.locator("article")).toHaveCount(20);
        await expect(page.getByRole("navigation", { name: "Подкатегории" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Типы матрасов Velsa" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Есть вопросы?" })).toBeVisible();
    });

    test("центрирует выдачу категории и подкатегории на семи ширинах", async ({ page }) => {
        const frames = [
            { width: 360, gutter: 16 },
            { width: 375, gutter: 16 },
            { width: 768, gutter: 36 },
            { width: 1024, gutter: 44 },
            { width: 1366, gutter: 125 },
            { width: 1440, gutter: 72 },
            { width: 1920, gutter: 75 },
        ];

        for (const path of ["/catalog/mattresses", "/catalog/spring-mattresses"]) {
            await page.goto(path);
            const products = page.getByRole("list", { name: "Товары каталога", exact: true });
            const heading = page.getByRole("heading", { level: 1 });
            const tabs = page.getByRole("navigation", { name: "Подкатегории" });
            await expect(tabs.locator('[aria-current="page"]')).toHaveAttribute("href", path);
            await expect(products.getByRole("article").first()).toBeVisible();

            for (const { width, gutter } of frames) {
                await test.step(`${path}, ширина ${width} px`, async () => {
                    await page.setViewportSize({ width, height: 900 });
                    const list = (await products.boundingBox())!;
                    const title = (await heading.boundingBox())!;
                    expect(list.x).toBeCloseTo(gutter, 0);
                    expect(list.x + list.width).toBeCloseTo(width - gutter, 0);
                    expect(title.x).toBeCloseTo(gutter, 0);
                    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
                        width,
                    );
                });
            }
        }
    });

    test("пагинация ведёт на вторую страницу и сохраняет сортировку", async ({ page }) => {
        await page.goto("/catalog/mattresses");
        const cards = page.getByRole("article");
        const secondPage = page.getByRole("link", { name: "2", exact: true });
        await expect(cards).toHaveCount(20);

        await secondPage.click();

        await expect(page).toHaveURL(/\/catalog\/mattresses\?page=2$/);
        await expect(cards).toHaveCount(2);
        await expect(secondPage).toHaveAttribute("aria-current", "page");

        await openSorting(page, "По популярности");
        await page.getByRole("link", { name: "Сначала дешевле" }).click();

        await expect(page).toHaveURL(/sort=price-asc/);
        await expect(page.locator("summary").filter({ hasText: "Сначала дешевле" })).toBeVisible();
        await expect(cards).toHaveCount(20);

        await secondPage.click();
        await expect(page).toHaveURL(/page=2/);
        await expect(page).toHaveURL(/sort=price-asc/);
        await expect(secondPage).toHaveAttribute("aria-current", "page");
        await expect(cards).toHaveCount(2);
    });

    test("применение фильтров сохраняет сортировку и сбрасывает страницу", async ({ page }) => {
        await page.goto("/catalog/mattresses?page=2&sort=price-asc");
        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(2);
        await expect(page.getByRole("link", { name: "2", exact: true })).toHaveAttribute(
            "aria-current",
            "page",
        );

        await openFilters(page);
        await page.getByRole("checkbox", { name: "Средняя" }).check();
        await page.getByRole("checkbox", { name: "90×200" }).check();
        await page.getByLabel("Минимальная цена").fill("20000");
        await page.getByRole("button", { name: "Применить фильтры" }).click();

        const filters = { minPrice: "20000", firmness: "Средняя", size: "90×200" };
        const query = () => Object.fromEntries(new URL(page.url()).searchParams);
        await expect.poll(query).toMatchObject({ ...filters, sort: "price-asc" });
        await expect(page).not.toHaveURL(/page=/);
        await expect(page.getByRole("checkbox", { name: "Средняя" })).toBeChecked();
        await expect(page.getByRole("checkbox", { name: "90×200" })).toBeChecked();
        await expect(page.getByLabel("Минимальная цена")).toHaveValue("20000");
        await expect(cards).toHaveCount(9);
        await expect(cards.first()).toContainText("Вельса Классик");

        await openSorting(page, "Сначала дешевле");
        await page.getByRole("link", { name: "Сначала дороже" }).click();
        await expect.poll(query).toMatchObject({ ...filters, sort: "price-desc" });
        await expect(cards).toHaveCount(9);
        await expect(cards.first()).toContainText("Вельса Люкс");

        await page.getByRole("link", { name: "Сбросить фильтры" }).first().click();

        await expect(page).toHaveURL(/\/catalog\/mattresses\?sort=price-desc$/);
        await openFilters(page);
        await expect(page.getByRole("checkbox", { name: "Средняя" })).not.toBeChecked();
        await expect(page.getByRole("checkbox", { name: "90×200" })).not.toBeChecked();
        await expect(page.getByLabel("Минимальная цена")).toHaveValue("");
        await expect(cards).toHaveCount(20);
    });

    test("фильтры можно изменить клавиатурой", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 900 });
        await page.goto("/catalog/mattresses");

        await openFilters(page);
        await page.keyboard.press("Tab");
        await expect(page.getByLabel("Минимальная цена")).toBeFocused();
        const firmness = page.getByRole("checkbox", { name: "Средняя" });
        await expect(firmness).toBeVisible();
        await expect(firmness).not.toBeChecked();
        await firmness.focus();
        await expect(firmness).toBeFocused();
        await page.keyboard.press("Space");
        await expect(firmness).toBeChecked();
    });

    test("прямая ссылка показывает серверно выбранные фильтры", async ({ page }) => {
        await page.goto(
            "/catalog/mattresses?minPrice=20000&maxPrice=50000&firmness=%D0%A1%D1%80%D0%B5%D0%B4%D0%BD%D1%8F%D1%8F&size=90%C3%97200",
        );

        await expect(page.getByRole("form", { name: "Фильтры каталога" })).toBeVisible();
        await expect(page.getByRole("checkbox", { name: "90×200" })).toBeChecked();
        await expect(page.getByRole("checkbox", { name: "Средняя" })).toBeChecked();
        await expect(page.locator("article").first()).toBeVisible();
        expect(await page.locator("article").count()).toBeLessThan(20);
    });

    test("пагинация сохраняет фильтры", async ({ page }) => {
        await page.goto("/catalog/mattresses?minPrice=0");
        await page.getByRole("link", { name: "2", exact: true }).click();

        await expect(page).toHaveURL(/minPrice=0/);
        await expect(page).toHaveURL(/page=2/);
        await expect(page.locator("article")).toHaveCount(2);
    });

    test("нулевая фильтрованная выдача предлагает сброс", async ({ page }) => {
        await page.goto("/catalog/mattresses?minPrice=999999999");

        await expect(page.getByLabel("Минимальная цена")).toHaveValue("999999999");
        await expect(
            page.getByRole("heading", {
                level: 2,
                name: "По выбранным фильтрам товары не найдены",
            }),
        ).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Страницы" })).toHaveCount(0);
        await page.getByRole("link", { name: "Сбросить фильтры" }).first().click();
        await expect(page).toHaveURL("/catalog/mattresses");
        await expect(page.locator("article")).toHaveCount(20);
    });

    test("переход в подкатегорию меняет заголовок и хлебные крошки", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await page
            .getByRole("navigation", { name: "Подкатегории" })
            .getByRole("link", { name: "Детские" })
            .click();

        await expect(page).toHaveURL(/\/catalog\/kids-mattresses$/);
        await expect(page.getByRole("heading", { level: 1, name: "Детские" })).toBeVisible();
        await expect(page.getByText("3 товара")).toBeVisible();

        const breadcrumbs = page.getByRole("navigation", { name: "Хлебные крошки" });
        await expect(breadcrumbs.getByRole("link", { name: "Главная" })).toBeVisible();
        await expect(breadcrumbs.getByRole("link", { name: "Матрасы" })).toBeVisible();
        await expect(breadcrumbs.getByRole("link", { name: "Детские" })).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    test("избранное сохраняется при переходе на товар и перезагрузке каталога", async ({
        page,
    }) => {
        const hydrationErrors: string[] = [];
        page.on("console", (message) => {
            if (
                message.type() === "error" &&
                /hydration|server rendered|didn't match/iu.test(message.text())
            ) {
                hydrationErrors.push(message.text());
            }
        });

        await page.goto("/catalog/mattresses");
        const card = page.locator("article").filter({ hasText: "Вельса Классик" }).first();
        await card.getByRole("button", { name: "Добавить в избранное" }).click();
        await expect(card.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        await card.getByRole("link", { name: "Вельса Классик" }).click();
        await expect(page.getByRole("heading", { level: 1, name: "Вельса Классик" })).toBeVisible();
        await page.goBack();

        const restoredCard = page.locator("article").filter({ hasText: "Вельса Классик" }).first();
        await expect(
            restoredCard.getByRole("button", { name: "Убрать из избранного" }),
        ).toHaveAttribute("aria-pressed", "true");

        await page.reload();
        await expect(
            page
                .locator("article")
                .filter({ hasText: "Вельса Классик" })
                .first()
                .getByRole("button", { name: "Убрать из избранного" }),
        ).toHaveAttribute("aria-pressed", "true");
        expect(hydrationErrors).toEqual([]);
    });

    test("пустая категория показывает пустое состояние", async ({ page }) => {
        await page.goto("/catalog/pillows");

        await expect(
            page.getByRole("heading", { level: 2, name: /пока нет товаров/ }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Смотреть матрасы" })).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Страницы" })).toHaveCount(0);
    });

    test("страница содержит метаданные и структурированные данные", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await expect(page).toHaveTitle(/Матрасы/);
        const jsonLd = await page
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent();
        expect(jsonLd).toContain("BreadcrumbList");
        expect(jsonLd).toContain("CollectionPage");
        expect(jsonLd).toContain("/catalog/mattresses");

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            /\/catalog\/mattresses$/,
        );
    });

    test("несуществующая категория отдаёт 404", async ({ page }) => {
        const response = await page.goto("/catalog/unknown-category");

        expect(response?.status()).toBe(404);
    });

    test("форма консультации проверяет поля и принимает заявку", async ({ page }) => {
        await page.goto("/catalog/mattresses");

        await expect(page.getByRole("textbox", { name: "Город" })).toHaveCount(0);

        await page.getByRole("button", { name: "Отправить" }).click();
        await expect(page.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
        await expect(page.getByText("Укажите российский номер телефона из 11 цифр.")).toBeVisible();

        await page.getByRole("textbox", { name: "Ваше имя" }).fill("Анна");
        await page.getByRole("textbox", { name: "Телефон" }).fill("+7 900 123-45-67");
        await page.getByRole("checkbox", { name: /Согласен на обработку/ }).check();
        await page.getByRole("button", { name: "Отправить" }).click();

        await expect(
            page.getByRole("region", { name: "Есть вопросы?" }).getByRole("status"),
        ).toContainText("перезвонит");
    });
});

for (const width of [1920, 768, 375]) {
    test(`каталог без горизонтальной прокрутки на ширине ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto("/catalog/mattresses");

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

        expect(overflow).toBeLessThanOrEqual(1);
    });
}
