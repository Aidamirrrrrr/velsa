// @vitest-environment node
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";

import { createSqliteAdapter, DEFAULT_SQLITE_BUSY_TIMEOUT_MS } from "./sqliteAdapter";
import { isSqliteBusyError, withSqliteBusyRetry } from "./sqliteRetry";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "prisma/migrations");

/** Та же копия драйвера, что загружает адаптер Prisma. */
const DRIVER_PATH = createRequire(
    createRequire(import.meta.url).resolve("@prisma/adapter-better-sqlite3"),
).resolve("better-sqlite3");

const LOCKED_SIGNAL = "locked";

/**
 * Отдельный процесс открывает своё соединение, берёт блокировку записи
 * и держит её заданное время. Нужен именно процесс: так конкурируют
 * экземпляры приложения, а блокировки POSIX в Linux не конфликтуют
 * внутри одного процесса, если в нём загружены разные копии SQLite.
 */
const LOCK_HOLDER_SOURCE = `
const { writeSync } = require("node:fs");
const [driverPath, dbPath, holdMs] = process.argv.slice(1);
const Database = require(driverPath);
const db = new Database(dbPath);
db.exec("BEGIN IMMEDIATE");
writeSync(1, "${LOCKED_SIGNAL}\\n");
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(holdMs));
db.exec("COMMIT");
db.close();
`;

type WriteLock = {
    /** Завершается, когда процесс отпустил блокировку и закрыл соединение. */
    released: Promise<void>;
};

function holdWriteLock(dbPath: string, holdMs: number): Promise<WriteLock> {
    const child = spawn(
        process.execPath,
        ["-e", LOCK_HOLDER_SOURCE, DRIVER_PATH, dbPath, String(holdMs)],
        { stdio: ["ignore", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
        stderr += chunk;
    });

    const released = new Promise<void>((resolve, reject) => {
        child.once("error", reject);
        child.once("exit", (code) =>
            code === 0
                ? resolve()
                : reject(new Error(`lock holder exited with ${code}: ${stderr}`)),
        );
    });

    return new Promise((resolve, reject) => {
        child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
            stdout += chunk;
            if (stdout.includes(LOCKED_SIGNAL)) {
                resolve({ released });
            }
        });
        released.catch(reject);
    });
}

async function applyMigrations(url: string): Promise<void> {
    const adapter = await createSqliteAdapter({ url }).connect();
    try {
        for (const migration of readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort()) {
            await adapter.executeScript(
                readFileSync(path.join(MIGRATIONS_DIR, migration, "migration.sql"), "utf8"),
            );
        }
    } finally {
        await adapter.dispose();
    }
}

describe("createSqliteAdapter", () => {
    let dir: string;
    let dbPath: string;
    let url: string;
    const clients: PrismaClient[] = [];

    function connect(busyTimeoutMs: number): PrismaClient {
        const client = new PrismaClient({ adapter: createSqliteAdapter({ url, busyTimeoutMs }) });
        clients.push(client);
        return client;
    }

    beforeEach(async () => {
        dir = mkdtempSync(path.join(tmpdir(), "velsa-sqlite-"));
        dbPath = path.join(dir, "test.db");
        url = `file:${dbPath}`;
        await applyMigrations(url);
    });

    afterEach(async () => {
        await Promise.all(clients.splice(0).map((client) => client.$disconnect()));
        rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    });

    it("включает WAL и задаёт busy_timeout для соединения", async () => {
        const prisma = connect(1234);

        const [journal] = await prisma.$queryRaw<{ journal_mode: string }[]>`PRAGMA journal_mode`;
        const [busy] = await prisma.$queryRaw<{ timeout: number | bigint }[]>`PRAGMA busy_timeout`;

        expect(journal.journal_mode).toBe("wal");
        expect(Number(busy.timeout)).toBe(1234);
    });

    it("по умолчанию ждёт блокировку 5 секунд", async () => {
        const prisma = new PrismaClient({ adapter: createSqliteAdapter({ url }) });
        clients.push(prisma);

        const [busy] = await prisma.$queryRaw<{ timeout: number | bigint }[]>`PRAGMA busy_timeout`;

        expect(Number(busy.timeout)).toBe(DEFAULT_SQLITE_BUSY_TIMEOUT_MS);
    });

    it("отклоняет некорректный busy_timeout", () => {
        expect(() => createSqliteAdapter({ url, busyTimeoutMs: -1 })).toThrow(RangeError);
        expect(() => createSqliteAdapter({ url, busyTimeoutMs: 1.5 })).toThrow(RangeError);
    });

    it("запись дожидается снятия короткой блокировки", async () => {
        const prisma = connect(3000);
        await prisma.$queryRaw`SELECT 1`;
        const lock = await holdWriteLock(dbPath, 200);

        const startedAt = performance.now();
        const category = await prisma.category.create({
            data: { slug: "matrasy", name: "Матрасы" },
        });
        const waitedMs = performance.now() - startedAt;
        await lock.released;

        expect(category.slug).toBe("matrasy");
        expect(waitedMs).toBeGreaterThanOrEqual(100);
    });

    it("при блокировке дольше busy_timeout возвращает ошибку занятости", async () => {
        const prisma = connect(50);
        await prisma.$queryRaw`SELECT 1`;
        const lock = await holdWriteLock(dbPath, 500);

        const error: unknown = await prisma.category
            .create({ data: { slug: "toppery", name: "Топперы" } })
            .then(
                () => null,
                (reason: unknown) => reason,
            );
        await lock.released;

        expect(error).toMatchObject({ code: "P1008" });
        expect(isSqliteBusyError(error)).toBe(true);
    });

    it("withSqliteBusyRetry дожидается снятия длинной блокировки", async () => {
        const prisma = connect(50);
        await prisma.$queryRaw`SELECT 1`;
        const lock = await holdWriteLock(dbPath, 400);
        let attempts = 0;

        const category = await withSqliteBusyRetry(
            () => {
                attempts += 1;
                return prisma.category.create({ data: { slug: "podushki", name: "Подушки" } });
            },
            { maxAttempts: 20, baseDelayMs: 50, maxDelayMs: 100 },
        );
        await lock.released;

        expect(category.slug).toBe("podushki");
        expect(attempts).toBeGreaterThan(1);
        await expect(prisma.category.count()).resolves.toBe(1);
    });
});
