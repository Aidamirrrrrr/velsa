import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const readConfig = (path: string) => readFileSync(path, "utf8");
const publicKeys = [
    "NEXT_PUBLIC_SITE_URL",
    "NEXT_PUBLIC_VELSA_PHONE",
    "NEXT_PUBLIC_VELSA_EMAIL",
    "NEXT_PUBLIC_VELSA_SOCIALS",
];
const serverKeys = [
    "VELSA_PRIVACY_JSON",
    "VELSA_OFFER_JSON",
    "VELSA_TERMS_JSON",
    "VELSA_COOKIES_JSON",
    "VELSA_RETURNS_JSON",
    "VELSA_DETAILS_JSON",
    "VELSA_CHECKOUT_OPTIONS",
    "VELSA_STAFF_DIRECTORY",
    "VELSA_TRUST_EDGE",
    "VELSA_AUTH_ORIGIN",
    "VELSA_SMTP_USER",
    "VELSA_SMTP_APP_PASSWORD",
];
const optional = (key: string) => "${" + key + ":-}";

describe("production Docker configuration", () => {
    it("builds a standalone image that runs as an unprivileged user", () => {
        expect(readConfig("next.config.ts")).toMatch(/output:\s*["']standalone["']/);
        expect(readConfig("Dockerfile")).toMatch(/USER\s+node/);
    });

    it("excludes local credentials, dependencies, and SQLite files from build context", () => {
        const dockerignore = readConfig(".dockerignore");
        for (const pattern of [".env", ".git", "node_modules", "*.db", "*.sqlite"]) {
            expect(dockerignore).toContain(pattern);
        }
    });

    it("requires DATABASE_URL and stores SQLite on a named volume with an HTTP healthcheck", () => {
        const compose = readConfig("compose.yaml");
        expect(compose).toMatch(/DATABASE_URL:\s*\$\{DATABASE_URL:\?/);
        expect(compose).toMatch(/type:\s*volume/);
        expect(compose).toMatch(/healthcheck:/);
        expect(compose).toMatch(/service_completed_successfully/);
    });

    it("передаёт в сборку только публичные настройки до запуска Next", () => {
        const { app, migrate } = parse(readConfig("compose.yaml")).services;
        const builder = readConfig("Dockerfile")
            .split("FROM deps AS builder")[1]
            .split("RUN npm run build")[0];
        expect(app.build.args).toEqual(
            Object.fromEntries(publicKeys.map((key) => [key, optional(key)])),
        );
        for (const key of publicKeys) {
            expect(builder.split("\n")).toContain("ARG " + key);
        }
        expect(migrate.build).not.toHaveProperty("args");
    });

    it("передаёт серверные настройки только приложению без подстановки рабочих значений", () => {
        const { app, migrate } = parse(readConfig("compose.yaml")).services;
        const dockerfile = readConfig("Dockerfile");
        for (const key of serverKeys) {
            expect(app.environment[key]).toBe(optional(key));
            expect(dockerfile).not.toContain(key);
        }
        expect(app.environment.CI).toBe(optional("CI"));
        expect(app.environment).not.toHaveProperty("VELSA_TEST_FORMS");
        expect(Object.keys(migrate.environment)).toEqual(["DATABASE_URL"]);
        expect(migrate).not.toHaveProperty("env_file");
        expect(app).not.toHaveProperty("env_file");
    });

    it("изолирует smoke-проверку от локальных параметров магазина", () => {
        const smoke = readConfig("scripts/docker/smoke.sh");
        const unset = smoke
            .split("\n")
            .filter((line) => line.startsWith("unset "))
            .flatMap((line) => line.split(/\s+/).slice(1));
        expect(unset).toEqual(expect.arrayContaining([...publicKeys, ...serverKeys]));
        expect(smoke).toContain("docker compose --env-file /dev/null -f compose.yaml");
        expect(smoke).toContain("export CI=1");
    });

    it("uses the configured host port in the smoke check", () => {
        expect(readConfig("scripts/docker/smoke.sh")).toContain('export PORT="${PORT:-3000}"');
        expect(readConfig("scripts/docker/smoke.sh")).toContain("http://127.0.0.1:${PORT}/");
    });

    it("runs container build and persistence smoke in CI", () => {
        expect(readConfig(".github/workflows/ci.yml")).toMatch(/Docker production smoke/);
        expect(readConfig(".github/workflows/ci.yml")).toMatch(/scripts\/docker\/smoke\.sh/);
    });
});
