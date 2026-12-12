import { randomUUID } from "node:crypto";
import { readLetter } from "./helpers/localLogin";

import { expect, test, type Page } from "@playwright/test";

// Не сохраняем одноразовые ссылки и cookie даже для тестовых адресов.
test.use({ trace: "off" });

async function fits(page: Page) {
    const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        return document.documentElement.scrollWidth - window.innerWidth;
    });
    expect(overflow).toBeLessThanOrEqual(0);
}

async function requestLetter(page: Page, baseURL: string | undefined) {
    const email = "customer-" + randomUUID() + "@example.test";
    const field = page.getByRole("textbox", { name: "Электронная почта" });
    await field.fill(email);
    await field.press("Enter");
    await expect(page.getByRole("heading", { name: "Проверьте почту" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Повторить через/ })).toBeDisabled();
    await fits(page);
    return { link: await readLetter(email, baseURL), email };
}

for (const width of [375, 768, 1920]) {
    test(
        "Покупатель входит из шапки, меняет имя и выходит при ширине " + width,
        async ({ page, baseURL }) => {
            test.setTimeout(60_000);
            await page.setViewportSize({ width, height: 900 });
            await page.goto("/");
            const menu = page.getByRole("button", { name: "Меню" });
            if (await menu.isVisible()) {
                await menu.click();
                await page
                    .getByRole("dialog", { name: "Меню" })
                    .getByRole("link", { name: "Вход или регистрация" })
                    .click();
            } else {
                await page.getByRole("banner").getByRole("link", { name: "Войти" }).click();
            }
            await expect(page).toHaveURL(/\/login$/);
            await fits(page);
            const { email, link } = await requestLetter(page, baseURL);
            const scanner = await page.request.get(link.href);
            expect(scanner.status()).toBe(200);
            expect(scanner.headers()["referrer-policy"]).toBe("no-referrer");
            expect(scanner.headers()["cache-control"]).toContain("no-store");
            expect(scanner.headers()["x-robots-tag"]).toContain("noindex");
            expect(scanner.headers()["set-cookie"]).toBeUndefined();
            await page.goto(link.href);
            await expect(page).toHaveURL(/\/login\/confirm$/);
            await fits(page);
            const before = await page.context().cookies();
            expect(before.some((c) => c.name === "velsa-session")).toBe(false);
            expect(before.some((c) => c.name === "velsa-login" && c.httpOnly)).toBe(true);
            await page.getByRole("button", { name: "Подтвердить вход" }).press("Enter");
            await expect(page).toHaveURL(/\/account$/);
            await expect(page.getByRole("heading", { name: "Личный кабинет" })).toBeVisible();
            await expect(page.getByText(email, { exact: true })).toBeVisible();
            const session = (await page.context().cookies()).find(
                (c) => c.name === "velsa-session",
            );
            if (!session) throw new Error("Не выдана сессия");
            expect(session.httpOnly).toBe(true);
            expect(session.sameSite).toBe("Lax");
            await fits(page);
            const field = page.getByRole("textbox", { name: "Имя", exact: true });
            await field.fill("Мария");
            await page.getByRole("button", { name: "Сохранить изменения" }).click();
            await expect(page.getByText("Изменения сохранены")).toBeVisible();
            const response = await page.reload();
            expect(response?.headers()["cache-control"]).toContain("no-store");
            await expect(field).toHaveValue("Мария");
            await page.goto("/login");
            await expect(page).toHaveURL(/\/account$/);
            await page.getByRole("button", { name: "Выйти", exact: true }).click();
            await expect(page).toHaveURL(/\/login$/);
            expect((await page.context().cookies()).some((c) => c.name === "velsa-session")).toBe(
                false,
            );
            await page.context().addCookies([session]);
            await page.goto("/account");
            await expect(page).toHaveURL(/\/login$/);
        },
    );
}

test("Чужой браузер не расходует ссылку и может запросить собственную", async ({
    page,
    baseURL,
    browser,
}) => {
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login$/);
    const field = page.getByRole("textbox", { name: "Электронная почта" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(field).toHaveAttribute("type", "email");
    await expect(field).toHaveAttribute("autocomplete", "email");
    await field.focus();
    await page.keyboard.press("Tab");
    const send = page.getByRole("button", { name: "Получить ссылку" });
    await expect(send).toBeFocused();
    await expect(send).toHaveCSS("outline-style", "solid");
    const original = await send.evaluate((b) => getComputedStyle(b).backgroundColor);
    await send.hover();
    await expect
        .poll(() => send.evaluate((b) => getComputedStyle(b).backgroundColor))
        .not.toBe(original);
    const duration = await send.evaluate((b) => parseFloat(getComputedStyle(b).transitionDuration));
    expect(duration).toBeLessThan(0.001);
    await page.keyboard.press("Shift+Tab");
    await expect(field).toBeFocused();
    await field.fill("непочта");
    await field.press("Enter");
    await expect(field).toHaveAttribute("aria-invalid", "true");
    const { link } = await requestLetter(page, baseURL);
    const other = await browser.newPage();
    try {
        await other.goto(link.href);
        await expect(other).toHaveURL(/\/login\/confirm$/);
        await other.getByRole("button", { name: "Подтвердить вход" }).click();
        await expect(other.getByRole("alert").filter({ hasText: "другом браузере" })).toBeVisible();
        await other.getByRole("link", { name: "Запросить новую ссылку здесь" }).click();
        await expect(other).toHaveURL(/\/login$/);
    } finally {
        await other.close();
    }
    await page.goto(link.href);
    await expect(page).toHaveURL(/\/login\/confirm$/);
    await page.getByRole("button", { name: "Подтвердить вход" }).click();
    await expect(page).toHaveURL(/\/account$/);
});

test("Подтверждение входа недоступно до выполнения клиентского кода", async ({
    browser,
    baseURL,
}) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
    try {
        await page.goto("/login/confirm#local-synthetic-example");
        await expect(page.getByRole("button", { name: "Подтвердить вход" })).toBeDisabled();
        await expect(
            page.getByText("Для подтверждения включите JavaScript", { exact: false }),
        ).toBeVisible();
        expect((await page.context().cookies()).some((c) => c.name === "velsa-session")).toBe(
            false,
        );
    } finally {
        await page.close();
    }
});
