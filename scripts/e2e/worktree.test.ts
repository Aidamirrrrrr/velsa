// @vitest-environment node
import { existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runWorktree } from "./worktree.mjs";

afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
});

describe("Изолированный Playwright", () => {
    it.each(["", "0", "1023", "65536", "3000.5", "3186;echo", "3e3", "3186 "])(
        "отклоняет порт %j до запуска",
        (port) => {
            const launch = vi.fn();
            expect(() => runWorktree([port], launch)).toThrow(/порт/i);
            expect(launch).not.toHaveBeenCalled();
        },
    );

    it.each(["-c", "-cother.ts", "--config", "--config=other.ts"])(
        "не разрешает подменять конфигурацию через %s",
        (flag) => {
            expect(() => runWorktree(["3186", flag], vi.fn())).toThrow(/конфигурац/i);
        },
    );

    it("передаёт фильтры без shell, изолирует два запуска и удаляет только временные базы", () => {
        vi.stubEnv("DATABASE_URL", "file:./prisma/dev.db");
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com");
        const databases = new Set<string>();
        const filters = ["tests/e2e/home.spec.ts", "-g", "первый | второй", "--workers=1"];
        for (const port of ["3186", "3187"]) {
            const exit = runWorktree([port, ...filters], (args, env) => {
                expect(args).toEqual([
                    "test",
                    "--config",
                    "playwright.worktree.config.ts",
                    ...filters,
                ]);
                expect(env.NEXT_PUBLIC_SITE_URL).toBe(`http://127.0.0.1:${port}`);
                expect(env.PORT).toBe(port);
                expect(env.DATABASE_URL).toMatch(/^file:.*velsa-e2e-.*[\\/]test[.]db$/);
                const db = env.DATABASE_URL.slice(5);
                expect(existsSync(db)).toBe(false);
                writeFileSync(db, "временные данные");
                databases.add(db);
                return 1;
            });
            expect(exit).toBe(1);
        }
        expect(databases.size).toBe(2);
        for (const db of databases) expect(existsSync(dirname(db))).toBe(false);
        expect(process.env.DATABASE_URL).toBe("file:./prisma/dev.db");
    });

    it("очищает каталог даже при ошибке запуска процесса", () => {
        let directory = "";
        expect(() =>
            runWorktree(["3186"], (_, env) => {
                directory = dirname(env.DATABASE_URL.slice(5));
                throw new Error("Сбой запуска");
            }),
        ).toThrow("Сбой запуска");
        expect(directory).not.toBe("");
        expect(existsSync(directory)).toBe(false);
    });

    it("не запускает обычный globalSetup и не использует чужой сервер", async () => {
        vi.stubEnv("PORT", "3186");
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://127.0.0.1:3186");
        vi.stubEnv("DATABASE_URL", `file:${join(tmpdir(), "velsa-e2e-123abc", "test.db")}`);
        const config = (await import("../../playwright.worktree.config")).default;
        expect(config.globalSetup).toBeUndefined();
        expect(config.use?.baseURL).toBe("http://127.0.0.1:3186");
        expect(config.webServer).toMatchObject({
            reuseExistingServer: false,
            command: expect.stringMatching(
                /migrate deploy && .*db seed && .*--hostname 127.0.0.1 --port 3186$/,
            ),
            wait: { stdout: expect.any(RegExp) },
        });
        expect(config.webServer).not.toHaveProperty("url");
        expect(config.webServer).not.toHaveProperty("port");
        const standard = (await import("../../playwright.config")).default;
        expect(standard.globalSetup).toBe("./tests/e2e/global-setup.ts");
        expect(standard.use?.baseURL).toBe("http://localhost:3000");
        expect(standard.webServer).toMatchObject({
            command: "npm run dev",
            reuseExistingServer: !process.env.CI,
        });
    });

    it("отклоняет прямой запуск конфигурации с обычной базой", async () => {
        vi.stubEnv("PORT", "3186");
        vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://127.0.0.1:3186");
        vi.stubEnv("DATABASE_URL", "file:./prisma/dev.db");
        await expect(import("../../playwright.worktree.config")).rejects.toThrow(
            /test:e2e:worktree/,
        );
    });
});
