import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * Изолирует окружение одного запуска Playwright. Фильтры не попадают в shell.
 * @param {string[]} argv
 * @param {(args: string[], env: NodeJS.ProcessEnv & { DATABASE_URL: string }) => number} launch
 */
export function runWorktree([port, ...filters], launch) {
    if (!/^[1-9]\d{3,4}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) {
        throw new Error("Укажите порт от 1024 до 65535: npm run test:e2e:worktree -- 3186");
    }
    if (filters.some((arg) => /^(-c|--config(?:=|$))/.test(arg))) {
        throw new Error("В режиме worktree нельзя подменять конфигурацию Playwright.");
    }

    const directory = mkdtempSync(join(tmpdir(), "velsa-e2e-"));
    try {
        return launch(["test", "--config", "playwright.worktree.config.ts", ...filters], {
            ...process.env,
            PORT: port,
            NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${port}`,
            DATABASE_URL: `file:${join(directory, "test.db")}`,
        });
    } finally {
        rmSync(directory, { recursive: true, force: true, maxRetries: 3 });
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const cli = fileURLToPath(import.meta.resolve("@playwright/test/cli"));
    process.exitCode = runWorktree(process.argv.slice(2), (args, env) => {
        const result = spawnSync(process.execPath, [cli, ...args], { env, stdio: "inherit" });
        if (result.error) throw result.error;
        return result.status ?? 1;
    });
}
