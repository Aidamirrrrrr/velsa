import { expect, test } from "@playwright/test";

test("главная страница отвечает 200", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    await expect(page.locator("body")).toBeVisible();
});

test.describe("Главная: статичные блоки", () => {
    test("индексируемый контент есть в HTML без JavaScript", async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await page.goto("/");

        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            "Большой выбор матрасов от производителя",
        );
        await expect(
            page.getByRole("heading", { name: "Матрасы для дома, гостиниц и отелей" }),
        ).toBeVisible();
        await expect(page.getByRole("main").getByRole("link", { name: "Подушки" })).toHaveAttribute(
            "href",
            "/catalog/pillows",
        );

        const picker = page.getByRole("region", { name: "Не знаете, какой матрас выбрать?" });
        await expect(picker).toBeVisible();
        await expect(
            picker.getByRole("heading", {
                level: 2,
                name: "Не знаете, какой матрас выбрать?",
            }),
        ).toBeVisible();
        await expect(picker.getByRole("link", { name: "Позвонить нам" })).toHaveAttribute(
            "href",
            "tel:+78000000000",
        );
        await expect(picker.getByRole("textbox", { name: "Ваше имя" })).toBeVisible();
        await expect(picker.getByRole("textbox", { name: "Телефон" })).toBeVisible();
        await expect(picker.getByRole("checkbox", { name: /Согласен на обработку/ })).toBeVisible();
        await context.close();
    });

    test("карусели товаров доступны в HTML без JavaScript", async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await page.goto("/");

        const hits = page.getByRole("region", { name: "Хиты продаж" });
        const newItems = page.getByRole("region", { name: "Новинки" });
        await expect(hits.getByRole("listitem").first()).toBeVisible();
        await expect(newItems.getByRole("listitem").first()).toBeVisible();
        await expect(hits.getByRole("link").first()).toHaveAttribute("href", /\/product\//);
        await expect(newItems.getByRole("link").first()).toHaveAttribute("href", /\/product\//);
        await context.close();
    });

    test("фото первого экрана загружается сразу", async ({ page }) => {
        await page.goto("/");

        const hero = page.getByRole("img", { name: "Спальня с кроватью и матрасом Velsa" });
        await expect(hero).toHaveAttribute("loading", "eager");
        await expect(hero).toHaveAttribute("fetchpriority", "high");
    });

    test("форма подбора матраса проверяет поля и принимает заявку", async ({ page }) => {
        await page.goto("/");

        const picker = page.getByRole("region", { name: "Не знаете, какой матрас выбрать?" });

        await expect(picker.getByRole("textbox", { name: "Город" })).toBeVisible();

        await picker.getByRole("button", { name: "Отправить" }).click();
        await expect(picker.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
        await expect(
            picker.getByText("Укажите российский номер телефона из 11 цифр."),
        ).toBeVisible();

        const digits = `7${Date.now().toString().slice(-10)}`;
        const phone = `+${digits[0]} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(
            7,
            9,
        )}-${digits.slice(9, 11)}`;

        await picker.getByRole("textbox", { name: "Ваше имя" }).fill("Анна");
        await picker.getByRole("textbox", { name: "Город" }).fill("М");
        await picker.getByRole("textbox", { name: "Телефон" }).fill(phone);
        await picker.getByRole("checkbox", { name: /Согласен на обработку/ }).check();
        await picker.getByRole("button", { name: "Отправить" }).click();
        await expect(picker.getByText("Укажите город: от 2 до 60 символов.")).toBeVisible();

        await picker.getByRole("textbox", { name: "Город" }).fill("Москва");
        await picker.getByRole("button", { name: "Отправить" }).click();

        await expect(picker.getByRole("status")).toContainText("перезвонит");
    });

    for (const width of [1920, 768, 375]) {
        test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto("/");

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(overflow).toBe(false);
        });
    }
});
