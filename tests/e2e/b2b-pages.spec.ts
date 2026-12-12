import { expect, test } from "@playwright/test";

const pages = [
    {
        path: "/partners",
        source: "partners" as const,
        breadcrumb: "Партнерам",
        heading: "Стать партнером",
        section: "Как мы работаем",
    },
    {
        path: "/designers",
        source: "designers" as const,
        breadcrumb: "Дизайнерам",
        heading: "Предлагаем партнерство дизайнерам интерьера",
        section: "Связаться с нами",
    },
];

function uniqueTestClientIp(): string {
    return `198.51.100.${Math.floor(Math.random() * 254) + 1}`;
}

for (const pageInfo of pages) {
    test.describe(`B2B-страница ${pageInfo.path}`, () => {
        test("открывается по ссылке в подвале", async ({ page }) => {
            await page.goto("/");
            await page
                .getByRole("contentinfo")
                .getByRole("link", { name: pageInfo.breadcrumb })
                .click();

            await expect(page).toHaveURL(new RegExp(`${pageInfo.path}$`));
            await expect(page.getByRole("heading", { level: 1 })).toHaveText(pageInfo.heading);
        });

        test("содержимое, форма и крошки доступны без JavaScript", async ({ browser }) => {
            const context = await browser.newContext({ javaScriptEnabled: false });
            const page = await context.newPage();
            const response = await page.goto(pageInfo.path);

            expect(response?.status()).toBe(200);
            await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
            await expect(page.getByRole("heading", { level: 1 })).toHaveText(pageInfo.heading);
            await expect(
                page.getByRole("heading", { level: 2, name: pageInfo.section }),
            ).toBeVisible();
            await expect(page.getByRole("textbox", { name: "Компания" })).toBeVisible();
            await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
            await expect(page.getByRole("textbox", { name: "Телефон" })).toBeVisible();
            await expect(page).toHaveTitle(new RegExp(`${pageInfo.breadcrumb} — Velsa`));
            await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
                "href",
                new RegExp(`${pageInfo.path}$`),
            );

            const crumbs = page.getByRole("navigation", { name: "Хлебные крошки" });
            await expect(crumbs.getByRole("link", { name: "Главная" })).toHaveAttribute(
                "href",
                "/",
            );
            await expect(crumbs.getByRole("link", { name: pageInfo.breadcrumb })).toHaveAttribute(
                "aria-current",
                "page",
            );
            await context.close();
        });

        test("адрес включён в sitemap и llms.txt", async ({ request }) => {
            const sitemap = await (await request.get("/sitemap.xml")).text();
            const llms = await (await request.get("/llms.txt")).text();

            expect(sitemap).toMatch(new RegExp(`<loc>https?:\\/\\/[^<]+${pageInfo.path}<\\/loc>`));
            expect(llms).toContain(`[${pageInfo.breadcrumb}]`);
            expect(llms).toContain(pageInfo.path);
        });

        test("отклоняет некорректный email", async ({ page }) => {
            await page.setExtraHTTPHeaders({ "x-forwarded-for": uniqueTestClientIp() });
            await page.goto(pageInfo.path);
            await page.getByRole("textbox", { name: "Ваше имя" }).fill("Анна");
            await page.getByRole("textbox", { name: "Компания" }).fill("ООО Вельса");
            await page.getByRole("textbox", { name: "Email" }).fill("not-an-email");
            await page.getByRole("textbox", { name: "Телефон" }).fill("+7 900 123-45-67");
            await page.getByRole("checkbox", { name: /Согласен на обработку/ }).check();
            await page.getByRole("button", { name: "Отправить" }).click();

            await expect(page.getByText("Укажите корректный email.")).toBeVisible();
            await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue("not-an-email");
        });

        test("сохраняет заявку с корпоративными контактами", async ({ page }) => {
            const phone = `7${Date.now().toString().slice(-10)}`;
            const company = pageInfo.source === "partners" ? "ООО Оптовик" : "Студия Дизайна";
            const email =
                pageInfo.source === "partners" ? "partner@example.ru" : "designer@example.ru";
            await page.setExtraHTTPHeaders({ "x-forwarded-for": uniqueTestClientIp() });
            await page.goto(pageInfo.path);
            await page.getByRole("textbox", { name: "Ваше имя" }).fill("Анна");
            await page.getByRole("textbox", { name: "Компания" }).fill(company);
            await page.getByRole("textbox", { name: "Email" }).fill(email);
            await page
                .getByRole("textbox", { name: "Телефон" })
                .fill(
                    `+${phone.slice(0, 1)} (${phone.slice(1, 4)}) ${phone.slice(4, 7)}-${phone.slice(7, 9)}-${phone.slice(9)}`,
                );
            await page.getByRole("checkbox", { name: /Согласен на обработку/ }).check();
            await page.getByRole("button", { name: "Отправить" }).click();

            await expect(
                page
                    .getByRole("region", { name: "Оставьте заявку заполнив форму обратной связи" })
                    .getByRole("status"),
            ).toContainText("Спасибо");
        });

        for (const width of [1920, 1024, 768, 375]) {
            test(`нет горизонтальной прокрутки на ${width} px`, async ({ page }) => {
                await page.setViewportSize({ width, height: 900 });
                await page.goto(pageInfo.path);

                const overflow = await page.evaluate(
                    () => document.documentElement.scrollWidth > window.innerWidth,
                );
                expect(overflow).toBe(false);
            });
        }
    });
}
