import "server-only";
import { DEFAULT_SITE_URL } from "@/shared/config";

export function normalizeEmail(value: unknown) {
    if (typeof value !== "string" || value.length > 254 || /[\r\n]/.test(value)) return null;
    const email = value.trim().toLowerCase();
    const [local, domain, extra] = email.split("@");
    if (!local || !domain || extra !== undefined || local.length > 64 || !domain.includes("."))
        return null;
    if (!/^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*$/.test(local)) return null;
    if (!domain.split(".").every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part)))
        return null;
    return email;
}

export type AuthConfig =
    | { origin: string; transport: "local" }
    | { origin: string; transport: "yandex"; user: string; password: string };

type Environment = Readonly<Record<string, string | undefined>>;

/** Источник ссылки никогда не берётся из Host или других входящих заголовков. */
export function authConfig(env: Environment = process.env): AuthConfig | null {
    const production = env.NODE_ENV === "production";
    if (!production && env.NODE_ENV !== "development" && env.NODE_ENV !== "test") return null;
    const raw = production ? env.VELSA_AUTH_ORIGIN : env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL;
    if (!raw) return null;
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return null;
    }
    if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) return null;
    const origin = url.origin;
    if (!production) {
        if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.protocol !== "http:")
            return null;
        return { origin, transport: "local" };
    }
    if (env.CI || url.protocol !== "https:") return null;
    const user = normalizeEmail(env.VELSA_SMTP_USER);
    const password = env.VELSA_SMTP_APP_PASSWORD;
    if (!user || !password?.trim()) return null;
    return { origin, transport: "yandex", user, password };
}

export function acceptsOrigin(config: AuthConfig | null, origin: string | null) {
    return config !== null && origin === config.origin;
}

/** В браузер передаётся только режим, без настроек SMTP. */
export function loginMode() {
    return authConfig()?.transport ?? "offline";
}
