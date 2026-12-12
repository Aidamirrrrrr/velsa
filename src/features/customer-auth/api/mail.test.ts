// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { acceptsOrigin, authConfig, normalizeEmail, type AuthConfig } from "./config";
import { deliverLoginMail } from "./mail";

const { sendMail, createTransport } = vi.hoisted(() => {
    const sendMail = vi.fn().mockResolvedValue({ accepted: ["user@example.test"] });
    return { sendMail, createTransport: vi.fn(() => ({ sendMail })) };
});
vi.mock("nodemailer", () => ({ default: { createTransport } }));

const production = {
    NODE_ENV: "production",
    VELSA_AUTH_ORIGIN: "https://shop.example.test",
    VELSA_SMTP_USER: "shop@example.test",
    VELSA_SMTP_APP_PASSWORD: "fixture-only",
};
const config: AuthConfig = authConfig(production)!;

afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
});

describe("Почта для входа", () => {
    it("не принимает произвольные адреса, заголовки и несколько получателей", () => {
        expect(normalizeEmail(" USER+shop@Example.Test ")).toBe("user+shop@example.test");
        for (const value of [
            null,
            1,
            "@x.test",
            "a..b@c.test",
            "a@example.test,b@example.test",
            "a@b.test\r\nBcc: other@example.test",
            "a@localhost",
        ]) {
            expect(normalizeEmail(value)).toBeNull();
        }
    });

    it("разрешает только настроенный источник и закрывает production без транспорта", () => {
        expect(acceptsOrigin(config, production.VELSA_AUTH_ORIGIN)).toBe(true);
        for (const origin of [
            null,
            "https://other.example.test",
            "https://shop.example.test.attacker.test",
            "null",
        ])
            expect(acceptsOrigin(config, origin)).toBe(false);
        for (const key of ["VELSA_AUTH_ORIGIN", "VELSA_SMTP_USER", "VELSA_SMTP_APP_PASSWORD"])
            expect(authConfig({ ...production, [key]: "" })).toBeNull();
        for (const url of [
            "http://shop.example.test",
            "https://name@shop.example.test",
            "https://shop.example.test/path",
        ])
            expect(authConfig({ ...production, VELSA_AUTH_ORIGIN: url })).toBeNull();
        expect(authConfig({ ...production, CI: "true" })).toBeNull();
        expect(authConfig({ ...production, NODE_ENV: "development" })).toEqual({
            transport: "local",
            origin: "http://localhost:3000",
        });
    });

    it("не подключается к внешнему SMTP вне production или в CI", async () => {
        await expect(deliverLoginMail(config, "user@example.test", "x")).rejects.toThrow();
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("CI", "true");
        await expect(deliverLoginMail(config, "user@example.test", "x")).rejects.toThrow();
        await expect(
            deliverLoginMail(
                { transport: "local", origin: "http://localhost:3000" },
                "user@example.test",
                "x",
            ),
        ).rejects.toThrow();
        expect(createTransport).not.toHaveBeenCalled();
    });

    it("формирует кнопку и текстовую ссылку с фрагментом, передаёт их только в тестовый транспорт", async () => {
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("CI", undefined);
        await deliverLoginMail(config, "user@example.test", "one-time-secret");
        expect(createTransport).toHaveBeenCalledWith(
            expect.objectContaining({
                host: "smtp.yandex.ru",
                port: 465,
                secure: true,
                tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
                debug: false,
            }),
        );
        const url = "https://shop.example.test/login/confirm#one-time-secret";
        expect(sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                html: expect.stringContaining('href="' + url + '"'),
                text: expect.stringContaining(url),
            }),
        );
    });
});
