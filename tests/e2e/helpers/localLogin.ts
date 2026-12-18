import { createHash } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

export async function readLetter(email: string, baseURL: string | undefined) {
    const hash = createHash("sha256").update(email).digest("hex");
    const file = join(process.cwd(), ".next", "local-auth-mail", hash + ".html");
    const html = await readFile(file, "utf8");
    await unlink(file);
    const href = html.match(/<a href="([^"]+)"/)?.[1];
    if (!href) throw new Error("Письмо не содержит кнопку входа");
    const link = new URL(href);
    expect(link.origin).toBe(baseURL);
    expect(link.pathname).toBe("/login/confirm");
    expect(link.search).toBe("");
    expect(link.hash.length).toBe(44);
    return link;
}

export async function localLogin(page: Page, baseURL: string | undefined, email: string) {
    const url = new URL(baseURL ?? "");
    if (!["localhost", "127.0.0.1"].includes(url.hostname) || !email.endsWith("@example.test"))
        throw Error("Только локальная проверка");
    await page.goto("/login");
    const input = page.getByRole("textbox", { name: "Электронная почта" });
    await input.fill(email);
    await input.press("Enter");
    await expect(page.getByRole("heading", { name: "Проверьте почту" })).toBeVisible();
    const link = await readLetter(email, baseURL);
    await page.goto(link.href);
    // Enter без проверки готовности может попасть в ещё не гидратированный SSR.
    await expect.poll(() => page.evaluate(() => location.hash.length)).toBe(0);
    const confirm = page.getByRole("button", { name: "Подтвердить вход" });
    await expect(confirm).toBeEnabled();
    await confirm.press("Enter");
    await expect(page).toHaveURL(/\/account$/);
}
