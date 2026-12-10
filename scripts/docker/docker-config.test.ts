import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readConfig = (path: string) => readFileSync(path, "utf8");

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

    it("uses the configured host port in the smoke check", () => {
        expect(readConfig("scripts/docker/smoke.sh")).toContain('export PORT="${PORT:-3000}"');
        expect(readConfig("scripts/docker/smoke.sh")).toContain("http://127.0.0.1:${PORT}/");
    });

    it("runs container build and persistence smoke in CI", () => {
        expect(readConfig(".github/workflows/ci.yml")).toMatch(/Docker production smoke/);
        expect(readConfig(".github/workflows/ci.yml")).toMatch(/scripts\/docker\/smoke\.sh/);
    });
});
