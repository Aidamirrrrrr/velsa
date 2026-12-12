import { expect, test, type Page } from "@playwright/test";

const classic = "Вельса Классик";
const small = "80×190";
const large = "160×200";

function cartLink(page: Page, count: number) {
    return page.getByRole("link", { name: `Корзина, товаров: ${count}`, exact: true });
}

function itemQuantity(page: Page, size: string, title = classic) {
    return page.getByRole("spinbutton", {
        name: `Количество: ${title}, размер ${size}`,
        exact: true,
    });
}

async function order(page: Page, size: string, quantity = 1, action = "В корзину") {
    await page.getByLabel("Размеры", { exact: true }).selectOption(size);
    await page.getByRole("spinbutton", { name: "Количество", exact: true }).fill(String(quantity));
    await page.getByRole("button", { name: action, exact: true }).first().click();
}

test("общий остаток не позволяет повторно добавить лишнее в другом размере", async ({ page }) => {
    await page.goto("/catalog/mattresses");
    const link = page.getByRole("link", { name: classic, exact: true });
    const card = page.getByRole("article").filter({ has: link });
    await card.getByRole("combobox", { name: "Размер", exact: true }).selectOption(small);
    await card.getByRole("button", { name: "В корзину", exact: true }).click();
    await expect(cartLink(page, 1)).toBeVisible();

    await link.click();
    await expect(page).toHaveURL(/\/product\/velsa-classic$/);
    await order(page, small, 10);
    await expect(cartLink(page, 11)).toBeVisible();

    await order(page, large, 3);
    await expect(cartLink(page, 12)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /Добавили в корзину/ })).toContainText(
        `${large}, 1 шт.`,
    );

    await order(page, small);
    await expect(page.getByRole("status").filter({ hasText: /уже в корзине/i })).toBeVisible();
    await cartLink(page, 12).click();
    await expect(itemQuantity(page, small)).toHaveValue("11");
    await expect(itemQuantity(page, large)).toHaveValue("1");
});

test("предзаказ ограничен 99 единицами на размер, а не на все размеры", async ({ page }) => {
    await page.goto("/product/velsa-comfort");
    const action = "Оформить предзаказ";
    await order(page, small, 99, action);
    await expect(cartLink(page, 99)).toBeVisible();

    await order(page, small, 1, action);
    await expect(page.getByRole("status").filter({ hasText: /не более 99/i })).toBeVisible();
    await expect(cartLink(page, 99)).toBeVisible();
    await order(page, large, 1, action);
    await cartLink(page, 100).click();
    await expect(itemQuantity(page, small, "Вельса Комфорт")).toHaveValue("99");
    await expect(itemQuantity(page, large, "Вельса Комфорт")).toHaveValue("1");
});

test("ошибка количества возвращает фокус и не повторяет предыдущую покупку", async ({ page }) => {
    await page.goto("/product/velsa-classic");
    await order(page, small, 3);
    await expect(cartLink(page, 3)).toBeVisible();

    const quantity = page.getByRole("spinbutton", { name: "Количество", exact: true });
    const buy = page.getByRole("button", { name: "В корзину", exact: true }).first();
    await quantity.fill("0");
    await buy.press("Enter");
    await expect(quantity).toBeFocused();
    await expect(quantity).toHaveAccessibleDescription(/целое количество от 1 до 12/i);
    await expect(cartLink(page, 3)).toBeVisible();

    await quantity.fill("2");
    await buy.press("Enter");
    await expect(cartLink(page, 5)).toBeVisible();
    await expect(buy).toBeFocused();
});

async function expectTotal(page: Page, count: number, price: string) {
    const summary = page.getByRole("complementary", { name: "Итого" });
    await expect(summary.getByText(`Товаров, ${count} шт.`)).toBeVisible();
    await expect(summary.locator('[aria-live="polite"]')).toHaveText(price);
}

async function expectFits(page: Page) {
    const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(1);
}

for (const width of [1920, 768, 375]) {
    test.describe(`Путь покупателя на ${width} px`, () => {
        test.use({ viewport: { width, height: 900 } });

        test("каталог и поиск ведут в одну корзину с выбором и сохранением размеров", async ({
            page,
            context,
        }) => {
            const product = page
                .getByRole("main")
                .getByRole("link", { name: classic, exact: true });
            await test.step("Из каталога выбираем первый размер", async () => {
                await page.goto("/");
                await page.getByRole("link", { name: "Смотреть все матрасы" }).press("Enter");
                await expect(page).toHaveURL(/\/catalog\/mattresses$/);
                await product.press("Enter");
                await expect(page).toHaveURL(/\/product\/velsa-classic$/);
                await order(page, small);
                await expect(cartLink(page, 1)).toBeVisible();
            });

            await test.step("Через поиск добавляем тот же размер и ещё один", async () => {
                if (width < 1024) {
                    await page.getByRole("button", { name: "Меню" }).press("Enter");
                }
                const query = page.getByRole("combobox", { name: "Поиск по сайту" });
                await query.fill(classic);
                await query.press("Enter");
                await expect(
                    page.getByRole("heading", { name: "Результаты поиска" }),
                ).toBeVisible();
                // GET-форма загружает новый документ. Проверяем восстановление корзины до покупки.
                await expect(cartLink(page, 1)).toBeVisible();
                await product.press("Enter");
                await expect(page).toHaveURL(/\/product\/velsa-classic$/);
                await expect(cartLink(page, 1)).toBeVisible();
                await order(page, small);
                await expect(cartLink(page, 2)).toBeVisible();
                await order(page, large);
                await expect(cartLink(page, 3)).toBeVisible();
                await expectFits(page);
                await cartLink(page, 3).press("Enter");
            });

            await test.step("Сверяем обе строки и цены после перезагрузки", async () => {
                await expect(page).toHaveURL(/\/cart$/);
                await expectTotal(page, 3, "68 340 ₽");
                await page.reload();
                await expect(itemQuantity(page, small)).toHaveValue("2");
                await expect(itemQuantity(page, large)).toHaveValue("1");
                await expectTotal(page, 3, "68 340 ₽");
                await expectFits(page);
            });

            await test.step("Клавиатурой меняем количество, выбор и удаляем один размер", async () => {
                await page
                    .getByRole("button", {
                        name: `Увеличить количество: ${classic}, размер ${small}`,
                    })
                    .press("Enter");
                await expect(itemQuantity(page, small)).toHaveValue("3");
                await expectTotal(page, 4, "86 240 ₽");
                const check = page.getByRole("checkbox", {
                    name: `Выбрать ${classic}, размер ${large}`,
                });
                await check.press("Space");
                await expect(check).toBeFocused();
                await expect(page.getByRole("checkbox", { name: "Выбрать всё" })).toBeChecked({
                    indeterminate: true,
                });
                await expectTotal(page, 3, "53 700 ₽");
                await expect(cartLink(page, 4)).toBeVisible();
                await page
                    .getByRole("button", { name: `Удалить ${classic}, размер ${large}` })
                    .press("Enter");
                await expect(itemQuantity(page, large)).toHaveCount(0);
                await expect(cartLink(page, 3)).toBeVisible();
            });

            await test.step("Открываем корзину заново в том же браузере", async () => {
                await page.close();
                const reopened = await context.newPage();
                await reopened.goto("/cart");
                await expect(itemQuantity(reopened, small)).toHaveValue("3");
                await expect(itemQuantity(reopened, large)).toHaveCount(0);
                await expectTotal(reopened, 3, "53 700 ₽");
                await expect(cartLink(reopened, 3)).toBeVisible();
                await expectFits(reopened);
            });
        });
    });
}
