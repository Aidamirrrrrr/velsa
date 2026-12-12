// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const { cookieJar, requestHeaders } = vi.hoisted(() => ({
    cookieJar: vi.fn(),
    requestHeaders: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: cookieJar, headers: requestHeaders }));
vi.mock("@/shared/api/prisma", () => ({ prisma: {} }));
vi.mock("./mail", () => ({ deliverLoginMail: vi.fn() }));

afterEach(() => {
    vi.resetModules();
    vi.resetAllMocks();
    vi.unstubAllEnvs();
});

describe("Границы серверных действий кабинета", () => {
    it("не читает сессию и не запускает мутации без точного Origin", async () => {
        vi.stubEnv("NODE_ENV", "test");
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
        const { requestLogin, confirmLogin, updateName, logout } = await import("./actions");
        const form = new FormData();
        form.set("email", "user@example.test");
        form.set("token", "a".repeat(43));
        form.set("name", "Анна");
        for (const origin of [null, "https://other.example.test", "http://localhost:3001"]) {
            requestHeaders.mockResolvedValue(new Headers(origin ? { origin } : {}));
            expect(await requestLogin("idle", form)).toBe("unavailable");
            expect(await confirmLogin(form)).toBe("invalid");
            expect(await updateName("idle", form)).toBe("unavailable");
            expect(await logout()).toBe("unavailable");
        }
        expect(cookieJar).not.toHaveBeenCalled();
    });

    it("отвергает подменённые поля на сервере до обращения к базе", async () => {
        vi.stubEnv("NODE_ENV", "test");
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
        requestHeaders.mockResolvedValue(new Headers({ origin: "http://localhost:3000" }));
        const { requestLogin, confirmLogin, updateName } = await import("./actions");
        const form = new FormData();
        form.set("email", "x@y.test\r\nBcc: other@example.test");
        form.set("token", "not-a-link");
        expect(await requestLogin("idle", form)).toBe("invalid");
        expect(await confirmLogin(form)).toBe("invalid");
        for (const name of ["x".repeat(81), "имя\nдругое", "имя\u202Eскрыто"]) {
            form.set("name", name);
            expect(await updateName("idle", form)).toBe("invalid");
        }
        expect(cookieJar).not.toHaveBeenCalled();
    });

    it("не отправляет рабочее письмо при отсутствующей или устаревшей политике", async () => {
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("CI", "");
        vi.stubEnv("VELSA_AUTH_ORIGIN", "https://example.test");
        vi.stubEnv("VELSA_SMTP_USER", "test@example.test");
        vi.stubEnv("VELSA_SMTP_APP_PASSWORD", "test-only");
        vi.stubEnv("VELSA_PRIVACY_JSON", "");
        requestHeaders.mockResolvedValue(new Headers({ origin: "https://example.test" }));
        const { requestLogin } = await import("./actions");
        const form = new FormData();
        form.set("email", "buyer@example.test");
        form.set("consent", "on");
        form.set("policyVersion", "old");
        expect(await requestLogin("idle", form)).toBe("consent");
        vi.stubEnv(
            "VELSA_PRIVACY_JSON",
            JSON.stringify({ approved: true, sections: [{ title: "Тест", paragraphs: ["Тест"] }] }),
        );
        expect(await requestLogin("idle", form)).toBe("consent");
        expect(cookieJar).not.toHaveBeenCalled();
    });

    it("ограничивает production-cookie текущим HTTPS-хостом и запрещает чтение скриптом", async () => {
        vi.stubEnv("NODE_ENV", "production");
        const { cookieOptions, SESSION_COOKIE, BROWSER_COOKIE } = await import("./identity");
        expect(SESSION_COOKIE).toBe("__Host-velsa-session");
        expect(BROWSER_COOKIE).toBe("__Host-velsa-login");
        expect(cookieOptions(600_000)).toEqual({
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            path: "/",
            maxAge: 600,
        });
        expect(cookieOptions(0).maxAge).toBe(0);
    });
});
