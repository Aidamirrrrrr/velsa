// @vitest-environment node
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";
import { createSqliteAdapter } from "@/shared/api/sqliteAdapter";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "prisma/migrations");
const B2B_MIGRATION_SUFFIX = "_callback_request_b2b_fields";

async function applyMigrations(url: string, excludeB2bMigration = false): Promise<void> {
    const adapter = await createSqliteAdapter({ url }).connect();
    try {
        const migrations = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .filter((name) => !excludeB2bMigration || !name.endsWith(B2B_MIGRATION_SUFFIX))
            .sort();

        for (const migration of migrations) {
            await adapter.executeScript(
                readFileSync(path.join(MIGRATIONS_DIR, migration, "migration.sql"), "utf8"),
            );
        }
    } finally {
        await adapter.dispose();
    }
}

async function applyB2bMigration(url: string): Promise<void> {
    const migration = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .find((name) => name.endsWith(B2B_MIGRATION_SUFFIX));

    if (!migration) {
        return;
    }

    const adapter = await createSqliteAdapter({ url }).connect();
    try {
        await adapter.executeScript(
            readFileSync(path.join(MIGRATIONS_DIR, migration, "migration.sql"), "utf8"),
        );
    } finally {
        await adapter.dispose();
    }
}

async function withTemporaryDatabase(run: (url: string) => Promise<void>): Promise<void> {
    const directory = mkdtempSync(path.join(tmpdir(), "velsa-callback-migration-"));
    const url = `file:${path.join(directory, "test.db")}`;

    try {
        await run(url);
    } finally {
        rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
}

async function readCallbackColumns(url: string): Promise<string[]> {
    const prisma = new PrismaClient({ adapter: createSqliteAdapter({ url }) });
    try {
        const columns = await prisma.$queryRaw<Array<{ name: string }>>`
            PRAGMA table_info("callback_requests")
        `;
        return columns.map((column) => column.name);
    } finally {
        await prisma.$disconnect();
    }
}

describe("B2B request migration", () => {
    it("adds nullable company and email columns to a fresh database", async () => {
        await withTemporaryDatabase(async (url) => {
            await applyMigrations(url);

            const columns = await readCallbackColumns(url);

            expect(columns).toEqual(expect.arrayContaining(["company", "email"]));
        });
    });

    it("preserves existing callback requests with empty B2B fields", async () => {
        await withTemporaryDatabase(async (url) => {
            await applyMigrations(url, true);

            const adapter = await createSqliteAdapter({ url }).connect();
            try {
                await adapter.executeScript(`
                    INSERT INTO "callback_requests"
                        ("id", "name", "phone", "consent", "source", "dedupeKey")
                    VALUES
                        ('legacy-request', 'Анна', '79001234567', 1, 'home', 'legacy-key');
                `);
            } finally {
                await adapter.dispose();
            }

            await applyB2bMigration(url);

            const columns = await readCallbackColumns(url);
            expect(columns).toEqual(expect.arrayContaining(["company", "email"]));

            const prisma = new PrismaClient({ adapter: createSqliteAdapter({ url }) });
            try {
                const requests = await prisma.$queryRaw<
                    Array<{ id: string; company: string | null; email: string | null }>
                >`
                    SELECT "id", "company", "email"
                    FROM "callback_requests"
                    WHERE "id" = 'legacy-request'
                `;

                expect(requests).toEqual([{ id: "legacy-request", company: null, email: null }]);
            } finally {
                await prisma.$disconnect();
            }
        });
    });
});
