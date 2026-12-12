import { expect, test, type Locator, type Page } from "@playwright/test";

import { contacts } from "../../src/shared/config/site";

const contactPath = "/about#about-contacts";

function contactLink(container: Locator) {
    return container.getByRole("link", { name: "Контакты", exact: true });
}

async function reachContacts(page: Page, link: Locator) {
    await expect(link).toHaveAttribute("href", contactPath);
    await link.press("Enter");
    await expect(page).toHaveURL(/\/about#about-contacts$/);
    const heading = page.getByRole("heading", { name: "Контакты", level: 2 });
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
}

async function checkWidth(page: Page) {
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
    ).toBeLessThanOrEqual(1);
}

test("старый адрес: один 308 без переноса параметров и без дубликата в карте сайта", async ({
    request,
}) => {
    for (const path of ["/contacts", "/contacts?next=https%3A%2F%2Fexample.org"]) {
        const response = await request.get(path, { maxRedirects: 0 });
        expect(response.status()).toBe(308);
        expect(response.headers().location).toBe(contactPath);
    }
    const head = await request.head("/contacts", { maxRedirects: 0 });
    expect(head.status()).toBe(308);
    expect(head.headers().location).toBe(contactPath);

    const about = await request.get("/about", { maxRedirects: 0 });
    expect(about.status()).toBe(200);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();
    const xml = await sitemap.text();
    expect(xml).toContain("/about</loc>");
    expect(xml).not.toContain("/contacts");
});

test("раздел открыт до загрузки приложения: ссылки и фокус сохраняются после гидратации", async ({
    page,
}) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error" && /hydrat/i.test(message.text()))
            errors.push(message.text());
    });
    const scripts = Promise.withResolvers<void>();
    await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async (route) => {
        await scripts.promise;
        await route.continue();
    });

    const footer = page.getByRole("contentinfo");
    const company = footer.getByRole("button", { name: "О компании" });
    try {
        await page.goto("/delivery", { waitUntil: "commit" });
        // Стили должны выбрать мобильную навигацию, скрипты пока удерживаем.
        await expect(footer.getByRole("navigation", { name: "Разделы сайта" })).toHaveCount(1);
        await company.press("Enter");
        await expect(contactLink(footer)).toBeVisible();
        await expect(company).not.toHaveAttribute("aria-expanded");
    } finally {
        scripts.resolve();
    }

    await page.waitForLoadState("load");
    await expect(company).toHaveAttribute("aria-expanded", "true");
    await expect(company).toBeFocused();
    await expect(contactLink(footer)).toBeVisible();
    expect(errors).toEqual([]);
});

for (const width of [1920, 768, 375]) {
    test.describe(`Контакты на ${width} px`, () => {
        test.use({ viewport: { width, height: 900 } });

        test("шапка, меню и повторный переход из футера с клавиатуры", async ({ page }) => {
            await page.goto("/delivery");
            const header = page.getByRole("banner");
            if (width < 1024) {
                const trigger = header.getByRole("button", { name: "Меню" });
                const dialog = page.getByRole("dialog", { name: "Меню" });
                await trigger.press("Enter");
                await expect(dialog).toBeVisible();
                await page.keyboard.press("Escape");
                await expect(trigger).toBeFocused();
                await trigger.press("Enter");
                await expect(dialog.getByRole("link", { name: contacts.phone })).toHaveAttribute(
                    "href",
                    contacts.phoneHref,
                );
                await reachContacts(page, contactLink(dialog));
                await expect(dialog).toHaveCount(0);
            } else {
                await expect(header.getByRole("link", { name: contacts.phone })).toHaveAttribute(
                    "href",
                    contacts.phoneHref,
                );
                await expect(header.getByRole("link", { name: contacts.email })).toHaveAttribute(
                    "href",
                    contacts.emailHref,
                );
                await reachContacts(page, contactLink(header));
            }

            const footer = page.getByRole("contentinfo");
            if (width < 1024) {
                const customers = footer.getByRole("button", { name: "Покупателям" });
                const company = footer.getByRole("button", { name: "О компании" });
                await customers.press("Space");
                await expect(customers).toHaveAttribute("aria-expanded", "true");
                await company.press("Enter");
                await expect(customers).toHaveAttribute("aria-expanded", "false");
                await expect(company).toHaveAttribute("aria-expanded", "true");
                await expect(company).toBeFocused();
            }
            await reachContacts(page, contactLink(footer));
            await checkWidth(page);

            const missing = await page.goto("/contacts/unknown");
            expect(missing?.status()).toBe(404);
            await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
            const consultation = footer.getByRole("link", { name: "Консультация" });
            await expect(consultation).toHaveCSS("width", width < 1024 ? "158px" : "284px");
            await reachContacts(page, consultation);
            await page.goBack();
            await expect(page).toHaveURL(/\/contacts\/unknown$/);
            await expect(page.getByRole("heading", { name: "Страница не найдена" })).toBeVisible();
        });

        test.describe("без JavaScript", () => {
            test.use({ javaScriptEnabled: false });

            test("из гарантии в контакты: навигация, телефон и почта", async ({ page }) => {
                await page.goto("/warranty");
                const footer = page.getByRole("contentinfo");
                if (width < 1024) {
                    const company = footer.getByRole("button", { name: "О компании" });
                    const navigation = footer.getByRole("navigation", { name: "Разделы сайта" });
                    await expect(navigation).toHaveCSS("width", width === 768 ? "696px" : "343px");
                    await expect(navigation).toHaveCSS("height", "228px");
                    await company.press("Enter");
                    await expect(contactLink(footer)).toBeVisible();
                    await expect(navigation).toHaveCSS("height", "288px");
                }
                await checkWidth(page);
                await reachContacts(page, contactLink(footer));
                await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
                    "href",
                    /\/about$/,
                );
                const section = page.getByRole("region", { name: "Контакты" });
                for (const [label, href] of [
                    [contacts.phone, contacts.phoneHref],
                    [contacts.email, contacts.emailHref],
                ]) {
                    const links = section.getByRole("link", { name: label, exact: true });
                    await expect(links).toHaveCount(2);
                    for (const link of await links.all()) {
                        await expect(link).toHaveAttribute("href", href);
                    }
                }
                await expect(footer.getByRole("link", { name: contacts.phone })).toHaveAttribute(
                    "href",
                    contacts.phoneHref,
                );
                await expect(footer.getByRole("link", { name: "Написать письмо" })).toHaveAttribute(
                    "href",
                    contacts.emailHref,
                );
                await checkWidth(page);
            });
        });
    });
}
