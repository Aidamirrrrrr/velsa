import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import base, { testEnvironment } from "./playwright.config";

const port = Number(process.env.PORT);
const baseURL = `http://127.0.0.1:${port}`;
const database = process.env.DATABASE_URL;
const prefix = `file:${join(tmpdir(), "velsa-e2e-")}`;
if (
    !Number.isInteger(port) ||
    port < 1024 ||
    port > 65535 ||
    process.env.NEXT_PUBLIC_SITE_URL !== baseURL ||
    !database?.startsWith(prefix) ||
    !/^[a-zA-Z0-9]{6}[/\\]test[.]db$/.test(database.slice(prefix.length))
) {
    throw new Error("Используйте npm run test:e2e:worktree -- <порт>.");
}

export default defineConfig({
    ...base,
    globalSetup: undefined,
    use: { ...base.use, baseURL },
    webServer: {
        env: testEnvironment,
        command: `prisma migrate deploy && prisma db seed && next dev --hostname 127.0.0.1 --port ${port}`,
        reuseExistingServer: false,
        // Ответ на порту может принадлежать соседней ветке. Ждём вывод своего Next.
        wait: { stdout: /Ready in / },
        timeout: 120_000,
    },
});
