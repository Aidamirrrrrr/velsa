import { describe, expect, it } from "vitest";

import { BASELINE_CSP, CUSTOMER_CSP, CUSTOMER_HEADERS, SECURITY_HEADERS } from "./securityHeaders";

const value = (list: readonly { key: string; value: string }[], key: string) =>
    list.find((entry) => entry.key === key)?.value;

describe("заголовки безопасности", () => {
    it("включает HSTS поэтапно: короткий срок, без поддоменов и preload", () => {
        const hsts = value(SECURITY_HEADERS, "Strict-Transport-Security");
        expect(hsts).toBe("max-age=300");
        expect(hsts).not.toMatch(/includeSubDomains|preload/);
    });

    it("задаёт базовую CSP без script-src и style-src", () => {
        for (const directive of [
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'self'",
        ]) {
            expect(BASELINE_CSP).toContain(directive);
        }
        expect(BASELINE_CSP).not.toMatch(/script-src|style-src/);
        expect(value(SECURITY_HEADERS, "Content-Security-Policy")).toBe(BASELINE_CSP);
    });

    it("сохраняет строгую политику персональных страниц", () => {
        expect(CUSTOMER_CSP).toBe(
            "frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'",
        );
        expect(value(CUSTOMER_HEADERS, "Content-Security-Policy")).toBe(CUSTOMER_CSP);
        expect(value(CUSTOMER_HEADERS, "Referrer-Policy")).toBe("no-referrer");
        expect(value(CUSTOMER_HEADERS, "X-Frame-Options")).toBe("DENY");
    });
});
