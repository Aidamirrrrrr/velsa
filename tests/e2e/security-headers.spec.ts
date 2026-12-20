import { expect, test } from "@playwright/test";

test.describe("Заголовки безопасности", () => {
    test("главная отдаёт HSTS и базовую CSP", async ({ request }) => {
        const headers = (await request.get("/")).headers();

        expect(headers["strict-transport-security"]).toBe("max-age=300");
        expect(headers["content-security-policy"]).toContain("object-src 'none'");
        expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'");
        expect(headers["x-powered-by"]).toBeUndefined();
    });

    test("страница входа сохраняет строгую CSP", async ({ request }) => {
        const headers = (await request.get("/login")).headers();

        expect(headers["content-security-policy"]).toBe(
            "frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'",
        );
        expect(headers["strict-transport-security"]).toContain("max-age=300");
    });

    test("личный кабинет отдаёт строгую CSP и запрещает фреймы", async ({ request }) => {
        const response = await request.get("/account", { maxRedirects: 0 });
        const headers = response.headers();

        expect(headers["content-security-policy"]).toBe(
            "frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'",
        );
        expect(headers["x-frame-options"]).toBe("DENY");
        expect(headers["cache-control"]).toContain("no-store");
    });

    test("публичная страница не получает закрытые заголовки кабинета", async ({ request }) => {
        const headers = (await request.get("/")).headers();

        expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
        expect(headers["x-robots-tag"]).toBeUndefined();
    });
});
