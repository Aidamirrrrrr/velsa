import { expect, test } from "@playwright/test";

test.describe("Заголовки безопасности", () => {
    test("главная отдаёт HSTS и базовую CSP", async ({ request }) => {
        const headers = (await request.get("/")).headers();

        expect(headers["strict-transport-security"]).toBe("max-age=31536000; includeSubDomains");
        expect(headers["content-security-policy"]).toContain("object-src 'none'");
        expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'");
        expect(headers["x-powered-by"]).toBeUndefined();
    });

    test("страница входа сохраняет строгую CSP", async ({ request }) => {
        const headers = (await request.get("/login")).headers();

        expect(headers["content-security-policy"]).toBe(
            "frame-ancestors 'none'; form-action 'self'; base-uri 'self'",
        );
        expect(headers["strict-transport-security"]).toContain("max-age=31536000");
    });

    test("CSP не вызывает ошибок в консоли главной и корзины", async ({ page }) => {
        const violations: string[] = [];
        page.on("console", (message) => {
            if (/Content Security Policy|Refused to/i.test(message.text())) {
                violations.push(message.text());
            }
        });

        for (const path of ["/", "/cart"]) {
            await page.goto(path);
            await page.waitForLoadState("networkidle");
        }

        expect(violations).toEqual([]);
    });
});
