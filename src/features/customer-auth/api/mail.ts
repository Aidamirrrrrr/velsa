import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import nodemailer from "nodemailer";
import type { AuthConfig } from "./config";
import { digest, LINK_LIFETIME } from "./session";

function letter(origin: string, token: string) {
    const href = origin + "/login/confirm#" + token;
    const minutes = LINK_LIFETIME / 60_000;
    const notice =
        "Откройте ссылку в том же браузере, в котором вы запросили вход. Ссылка действует " +
        minutes +
        " минут.";
    const ignore = "Если вы не запрашивали вход, просто проигнорируйте письмо.";
    return {
        subject: "Вход в личный кабинет Velsa",
        text: "Войти в Velsa: " + href + "\n\n" + notice + "\n\n" + ignore,
        html:
            '<!doctype html><html lang="ru"><body style="font:16px/1.5 Arial,sans-serif;color:#1a1a1a">' +
            '<h1 style="font-size:24px">Вход в Velsa</h1><p>' +
            notice +
            "</p>" +
            '<a href="' +
            href +
            '" style="display:inline-block;background:#ae0000;color:#fff;padding:16px 28px;border-radius:8px;text-decoration:none">Войти в Velsa</a>' +
            "<p>" +
            ignore +
            "</p></body></html>",
    };
}

/** Локальный ящик не имеет HTTP-маршрута и недоступен в production. */
export async function deliverLoginMail(config: AuthConfig, to: string, token: string) {
    const message = letter(config.origin, token);
    if (config.transport === "local") {
        if (process.env.NODE_ENV === "production") throw new Error("Локальная почта недоступна");
        const directory = join(process.cwd(), ".next", "local-auth-mail");
        await mkdir(directory, { recursive: true, mode: 0o700 });
        await writeFile(join(directory, digest(to) + ".html"), message.html, { mode: 0o600 });
        return;
    }
    if (process.env.NODE_ENV !== "production" || process.env.CI)
        throw new Error("Внешняя отправка отключена");
    const sender = nodemailer.createTransport({
        host: "smtp.yandex.ru",
        port: 465,
        secure: true,
        auth: { user: config.user, pass: config.password },
        tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
        logger: false,
        debug: false,
        disableFileAccess: true,
        disableUrlAccess: true,
    });
    const result = await sender.sendMail({
        ...message,
        from: { name: "Velsa", address: config.user },
        to: { name: "", address: to },
        headers: { "Auto-Submitted": "auto-generated" },
    });
    if (!result.accepted.length) throw new Error("Сервер не принял письмо");
}
