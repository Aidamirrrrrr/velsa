import { expect, test } from "@playwright/test";

async function addFirstProductFromCatalog(page: import("@playwright/test").Page) {
    await page.goto("/catalog/mattresses");
    await page.getByRole("button", { name: "В корзину" }).first().click();
    await expect(page.getByRole("link", { name: /Корзина, товаров: 1/ })).toBeVisible();
}

test.describe("Оформление заказа", () => {
    test("пустая корзина предлагает перейти в каталог", async ({ page }) => {
        const response = await page.goto("/checkout");

        expect(response?.status()).toBe(200);
        await expect(
            page.getByRole("heading", { level: 1, name: "Оформление заказа" }),
        ).toBeVisible();
        await expect(
            page.getByRole("heading", { name: "В корзине пока нет товаров" }),
        ).toBeVisible();
        await expect(page.getByRole("link", { name: "Вернуться в корзину" })).toHaveAttribute(
            "href",
            "/cart",
        );
    });

    test("показывает ошибки обязательных полей и не оформляет заказ", async ({ page }) => {
        await addFirstProductFromCatalog(page);
        await page.goto("/checkout");

        await page.getByRole("button", { name: "Оформить заказ" }).click();

        await expect(page.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
        await expect(page.getByText(/Без согласия на обработку данных/)).toBeVisible();
        await expect(
            page.getByRole("list", { name: "Состав заказа" }).getByRole("listitem"),
        ).toHaveCount(1);
    });

    test("оформляет заказ из корзины и очищает её", async ({ page }) => {
        await addFirstProductFromCatalog(page);
        await page.goto("/checkout");

        await page.getByLabel("Имя*").fill("Анна Тестовая");
        await page.getByLabel("Телефон*").fill("+7 900 000-00-01");
        await page.getByLabel("Комментарий к заказу").fill("e2e");
        await page.getByLabel("Принимаю условия публичной оферты").check();
        await page.getByLabel("Согласен на обработку персональных данных").check();
        await page.getByRole("button", { name: "Оформить заказ" }).click();

        await expect(page.getByRole("heading", { name: /Заказ № \d+ оформлен/ })).toBeVisible();
        await expect(page.getByRole("link", { name: "Корзина" })).toBeVisible();
    });

    for (const [width, commentHeight, stacked] of [
        [1920, 345, false],
        [768, 333, true],
        [375, 248, true],
    ] as const) {
        test(`на ${width} px поля соответствуют макету и сохраняют связанные подписи`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 1080 });
            await addFirstProductFromCatalog(page);
            await page.goto("/checkout");

            const name = page.getByLabel("Имя*", { exact: true });
            const phone = page.getByLabel("Телефон*", { exact: true });
            const comment = page.getByLabel("Комментарий к заказу", { exact: true });
            for (const [input, field, label, expectedHeight] of [
                [name, name.locator(".."), "Имя*", 62],
                [phone, phone.locator(".."), "Телефон*", 62],
                [comment, comment, "Комментарий к заказу", commentHeight],
            ] as const) {
                const text = page.locator("label").filter({ hasText: label });
                await expect(input).toBeVisible();
                const bounds = (await field.boundingBox())!;
                const caption = (await text.boundingBox())!;

                expect(bounds.height).toBe(expectedHeight);
                expect(caption.x).toBeGreaterThan(bounds.x);
                expect(caption.y).toBeGreaterThan(bounds.y);
                expect(caption.y + caption.height).toBeLessThan(bounds.y + bounds.height);
                await text.click();
                await expect(input).toBeFocused();
            }

            const nameBounds = (await name.boundingBox())!;
            const phoneBounds = (await phone.boundingBox())!;
            if (stacked) {
                expect(phoneBounds.x).toBe(nameBounds.x);
                expect(phoneBounds.y).toBeGreaterThanOrEqual(nameBounds.y + nameBounds.height);
            } else {
                expect(phoneBounds.x).toBeGreaterThanOrEqual(nameBounds.x + nameBounds.width);
                expect(phoneBounds.y).toBe(nameBounds.y);
            }
        });
    }

    test("на 375 px подписи согласий остаются рядом с флажками", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 900 });
        await addFirstProductFromCatalog(page);
        await page.goto("/checkout");

        for (const label of [
            "Согласен на обработку персональных данных",
            "Принимаю условия публичной оферты",
        ]) {
            const checkbox = page.getByRole("checkbox", { name: label });
            const caption = page.getByText(label, { exact: true });
            await expect(checkbox).toBeVisible();
            const box = (await checkbox.boundingBox())!;
            const text = (await caption.boundingBox())!;

            expect(text.x).toBeGreaterThan(box.x + box.width);
            expect(text.y).toBeLessThan(box.y + box.height);
            await caption.click();
            await expect(checkbox).toBeChecked();
        }
        await page.getByRole("button", { name: "Оформить заказ" }).click();
        await expect(page.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
        await expect(
            page.getByRole("checkbox", { name: "Принимаю условия публичной оферты" }),
        ).toBeChecked();
    });

    for (const width of [1920, 768, 375]) {
        test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await addFirstProductFromCatalog(page);
            await page.goto("/checkout");
            await expect(page.getByRole("button", { name: "Оформить заказ" })).toBeVisible();

            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth > window.innerWidth,
            );
            expect(overflow).toBe(false);
        });
    }
});
