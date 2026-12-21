import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { localLogin } from "./helpers/localLogin";

test.use({ trace: "off" });

async function addSizes(page: Page, slug = "velsa-classic") {
    await page.goto("/product/" + slug);
    const available = Number(
        await page.getByRole("spinbutton", { name: "Количество", exact: true }).getAttribute("max"),
    );
    expect(available).toBeGreaterThan(1);
    for (const [index, size] of ["80×190", "160×200"].entries()) {
        await page.getByLabel("Размеры").selectOption(size);
        await page.getByRole("button", { name: "В корзину", exact: true }).first().click();
        await expect(
            page.getByRole("link", { name: "Корзина, товаров: " + (index + 1) }),
        ).toBeVisible();
    }
    await page.getByRole("link", { name: "Корзина, товаров: 2" }).click();
    await expect(page.getByRole("checkbox", { name: /160×200/ })).toBeChecked();
    return available;
}

async function fits(page: Page) {
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(1);
}

test("Выбор размера, адрес покупателя, заказ, менеджер и сводка владельца", async ({
    page,
    browser,
    baseURL,
}) => {
    test.setTimeout(100000);
    const hydration: string[] = [];
    page.on("console", (message) => {
        if (
            message.type() === "error" &&
            /hydration|didn't match|server rendered/i.test(message.text())
        )
            hydration.push(message.text());
    });
    await localLogin(page, baseURL, randomUUID() + "@example.test");
    await expect(page.getByRole("link", { name: "Рабочий кабинет" })).toHaveCount(0);
    await page.getByText("Добавить адрес", { exact: true }).click();
    await page.getByLabel("Адрес доставки", { exact: true }).fill("Тестовый город, дом 1");
    await page.getByLabel("Согласен на обработку персональных данных").check();
    await page.getByRole("button", { name: "Сохранить адрес" }).click();
    await expect(page.getByText("Адрес сохранён", { exact: true })).toBeVisible();

    // Только этот сценарий изменяет остаток «Вельса Ночь». Другие проверки
    // читают «Вельса Классик» с фиксированным остатком и выполняются параллельно.
    const available = await addSizes(page, "velsa-night");
    await page.getByRole("checkbox", { name: /160×200/ }).press("Space");
    await page.getByRole("link", { name: "Перейти к оформлению" }).press("Enter");
    await expect(page).toHaveURL(/\/checkout#selected=/);
    const products = page.getByRole("list", { name: "Состав заказа" });
    await expect(products.getByRole("listitem")).toHaveCount(1);
    await expect(products).toContainText("80×190");
    const address = page.getByLabel("Адрес из личного кабинета");
    const [addressId] = await address.selectOption({ label: "Тестовый город, дом 1" });
    await page.getByRole("button", { name: "Оформить заказ" }).click();
    await expect(page.getByText("Укажите имя: не меньше двух символов.")).toBeVisible();
    await expect(address).toHaveValue(addressId);
    await page.getByLabel("Имя*").fill("Тестовый клиент");
    await page.getByLabel("Телефон*").fill("+7 900 000-00-02");
    await page.getByLabel("Принимаю условия публичной оферты").check();
    await page.getByLabel("Согласен на обработку персональных данных").check();
    await page.getByRole("button", { name: "Оформить заказ" }).click();
    const success = page.getByRole("heading", { name: /Заказ № \d+ оформлен/ });
    await expect(success).toBeVisible();
    const number = (await success.innerText()).match(/\d+/)?.[0];
    if (!number) throw Error("Нет номера заказа");
    await page.goto("/cart");
    await expect(page.getByRole("checkbox", { name: /160×200/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /80×190/ })).toHaveCount(0);
    await page.goto("/account");
    await page.getByText("Тестовый город, дом 1", { exact: true }).click();
    await page.getByRole("button", { name: "Удалить адрес" }).click();
    await expect(page.getByText("Адрес удалён из кабинета")).toBeVisible();
    await page.getByText("№ " + number + " · Новый").click();
    await expect(page.getByText("Адрес: Тестовый город, дом 1")).toBeVisible();
    expect(hydration).toEqual([]);

    const staff = await browser.newPage({ baseURL });
    try {
        const seed = process.env.PW_VELSA_RUN;
        if (!seed) throw Error("Нет изолированной тестовой сессии");
        await localLogin(
            staff,
            baseURL,
            "manager-" + seed + "-" + test.info().retry + "@example.test",
        );
        await staff.getByRole("link", { name: "Рабочий кабинет" }).click();
        await expect(staff.getByRole("link", { name: "Журнал", exact: true })).toHaveCount(0);
        await staff.getByLabel("Номер заказа").fill(number);
        await staff.getByRole("button", { name: "Применить" }).click();
        await expect(staff).toHaveURL(
            (url) => url.pathname === "/staff" && url.searchParams.get("id") === number,
        );
        const card = staff.getByRole("article").filter({ hasText: "Заказ № " + number });
        await card.getByText(/Состав на/).click();
        await expect(card).toContainText("80×190");
        await expect(card).not.toContainText("160×200");
        const confirmOrder = card.getByRole("button", { name: "Подтвердить заказ" });
        await expect(confirmOrder).toBeEnabled();
        await confirmOrder.click();
        await expect(staff.getByRole("dialog", { name: "Изменить статус?" })).toBeVisible();
        await staff.getByRole("dialog").getByRole("button", { name: "Сохранить статус" }).click();
        await expect(card.getByText("Подтверждён", { exact: true })).toBeVisible();
        await card.getByText("Заметки сотрудников").click();
        const privateNote = "Уточнение менеджера для смены";
        await card.getByLabel("Внутренняя заметка").fill(privateNote);
        await card.getByRole("button", { name: "Добавить заметку" }).press("Enter");
        await expect(card.getByText("Заметка сохранена")).toBeVisible();
        await expect(card.getByText(privateNote)).toBeVisible();
        await staff.goto("/staff?tab=events");
        await expect(staff.getByRole("heading", { name: "Журнал" })).toHaveCount(0);
        await page.reload();
        await expect(page.getByText("№ " + number + " · Подтверждён")).toBeVisible();

        await expect(page.getByText(privateNote)).toHaveCount(0);
        await page.goto("/product/velsa-night");
        await expect(
            page.getByRole("spinbutton", { name: "Количество", exact: true }),
        ).toHaveAttribute("max", String(available - 1));

        await staff.goto("/staff");
        await staff
            .getByRole("navigation", { name: "Рабочие разделы" })
            .getByRole("link", { name: "Товары" })
            .click();
        await staff.getByLabel("Адрес или ID товара").fill("velsa-night");
        await staff.getByRole("button", { name: "Применить" }).click();
        await expect(staff).toHaveURL(
            (url) => url.pathname === "/staff" && url.searchParams.get("id") === "velsa-night",
        );
        await expect(staff.getByRole("article")).toHaveCount(2);
        await staff.getByText("Создать товар", { exact: true }).click();
        await expect(staff.getByRole("button", { name: "Опубликовать товар" })).toBeVisible();
        await staff.getByText("Создать товар", { exact: true }).click();
        const editor = staff.getByRole("article").filter({ hasText: "Вельса Ночь" });
        await editor.getByText("Изменить товар").click();
        await expect(editor.getByLabel("Общий остаток, шт.")).toHaveValue(String(available - 1));
        await expect(editor.getByLabel("Адрес товара")).toHaveAttribute("readonly", "");
        for (const width of [1920, 768, 375, 360]) {
            await staff.setViewportSize({ width, height: 900 });
            await fits(staff);
        }
        await staff.setViewportSize({ width: 1024, height: 900 });
        await editor
            .getByLabel("Описание", { exact: true })
            .fill("Тестовое описание модели после проверки");
        await editor.getByLabel("Данные проверены.", { exact: false }).check();
        await editor.getByRole("button", { name: "Сохранить товар" }).click();
        await expect(editor.getByText("Товар сохранён")).toBeVisible();
        await staff.reload();
        await staff.getByText("Изменить товар", { exact: true }).click();
        await expect(editor.getByLabel("Описание", { exact: true })).toHaveValue(
            "Тестовое описание модели после проверки",
        );

        await staff.goto("/account");
        await staff.getByRole("button", { name: "Выйти", exact: true }).click();
        await expect(staff).toHaveURL(/\/login$/);
        await localLogin(
            staff,
            baseURL,
            "owner-" + seed + "-" + test.info().retry + "@example.test",
        );
        await staff.getByRole("link", { name: "Рабочий кабинет" }).click();
        await staff.getByRole("link", { name: "Активность", exact: true }).click();
        for (const width of [1920, 768, 375, 360]) {
            await staff.setViewportSize({ width, height: 900 });
            await expect(staff.getByText("Смена статуса заказа · 1")).toBeVisible();
            await fits(staff);
        }
        await expect(staff.getByText("Заметка о заказе · 1")).toBeVisible();
        await expect(staff.getByText("Изменение товара · 1")).toBeVisible();
        await staff
            .getByRole("article")
            .filter({ hasText: "Смена статуса заказа" })
            .getByRole("link", { name: "Показать события" })
            .press("Enter");
        await expect(staff.getByRole("article")).toHaveCount(1);
        await expect(staff.getByRole("article")).toContainText("Новый → Подтверждён");
        await expect(staff.getByRole("article")).not.toContainText("Тестовый клиент");
        await fits(staff);
    } finally {
        await staff.close();
    }
});

test("Сохранённая копия на двух устройствах: отдельный вход, подтверждение и удаление", async ({
    page,
    browser,
    baseURL,
}) => {
    test.setTimeout(140000);
    const email = randomUUID() + "@example.test";
    await localLogin(page, baseURL, email);
    const firstLogin = Date.now();
    await addSizes(page);
    await page.getByRole("button", { name: "Сохранить корзину" }).click();
    await expect(page.getByText("Корзина сохранена в кабинете.")).toBeVisible();
    const second = await browser.newPage({ baseURL, viewport: { width: 375, height: 850 } });
    try {
        await second.goto("/cart");
        await expect(second.getByRole("button", { name: "Восстановить" })).toHaveCount(0);
        // Каждый браузер получает своё письмо: серверное ограничение в 60 секунд не отключаем.
        await expect
            .poll(() => Date.now() - firstLogin, { timeout: 70000, intervals: [3000] })
            .toBeGreaterThan(60000);
        await localLogin(second, baseURL, email);
        await second.getByRole("link", { name: "Моя корзина и сохранённая копия" }).click();
        await second.getByRole("button", { name: "Восстановить" }).press("Enter");
        const dialog = second.getByRole("dialog", { name: "Проверьте состав корзины" });
        await expect(dialog).toContainText("80×190");
        await expect(dialog).toContainText("160×200");
        await fits(second);
        await second.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await expect(second.getByRole("button", { name: "Восстановить" })).toBeFocused();
        await second.getByRole("button", { name: "Восстановить" }).press("Enter");
        await dialog.getByRole("button", { name: "Заменить текущую корзину" }).click();
        await expect(second.getByRole("checkbox", { name: /80×190/ })).toBeChecked();
        await second.getByRole("button", { name: "Удалить копию" }).click();
        await second.getByRole("button", { name: "Да, удалить копию" }).click();
        await expect(
            second.getByText("Сохранённая копия удалена. Текущая корзина не изменилась."),
        ).toBeVisible();
        await page.reload();
        await expect(page.getByRole("button", { name: "Восстановить" })).toHaveCount(0);
        await expect(page.getByRole("checkbox", { name: /160×200/ })).toBeChecked();
    } finally {
        await second.close();
    }
});

test("Во время обновления копии Tab не уходит за открытое окно корзины", async ({
    page,
    baseURL,
}, info) => {
    await page.setViewportSize({ width: 375, height: 850 });
    await localLogin(page, baseURL, randomUUID() + "@example.test");
    await addSizes(page);
    await page.getByRole("button", { name: "Сохранить корзину", exact: true }).click();
    await expect(page.getByText("Корзина сохранена в кабинете.")).toBeVisible();

    const opener = page.getByRole("button", { name: "Обновить копию", exact: true });
    const dialog = page.getByRole("dialog", { name: "Заменить сохранённую копию?" });
    await opener.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.press("Enter");
    const confirm = dialog.getByRole("button", { name: "Да, заменить копию" });
    const close = dialog.getByRole("button", { name: "Закрыть" });
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
        release = resolve;
    });
    let held = false;
    await page.route(
        (url) => url.origin === baseURL && url.pathname === "/cart",
        async (route) => {
            if (!held && route.request().method() === "POST") {
                held = true;
                await pending;
            }
            await route.continue();
        },
    );
    const capture = !process.env.CI && process.env.VELSA_LOCAL_CAPTURES === "1";

    try {
        await expect(close).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(confirm).toBeFocused();
        if (capture) {
            await dialog.screenshot({
                path: info.outputPath("cart-modal-before-submit.png"),
                animations: "disabled",
            });
        }
        await page.keyboard.press("Enter");
        await expect.poll(() => held).toBe(true);
        await expect(confirm).toBeDisabled();
        await expect(dialog).toHaveAttribute("aria-modal", "true");
        const scrollBeforeTab = await page.evaluate(() => window.scrollY);
        await page.keyboard.press("Tab");
        await expect(close).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(close).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(dialog).toBeVisible();
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollBeforeTab);
        if (capture) {
            await dialog.screenshot({
                path: info.outputPath("cart-modal-pending-tab.png"),
                animations: "disabled",
            });
        }
    } finally {
        release();
    }

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Корзина сохранена в кабинете.")).toBeVisible();
    await expect(opener).toBeFocused();
    await expect(page.getByRole("checkbox", { name: /80×190/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /160×200/ })).toBeChecked();
});
