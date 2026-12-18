import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PrismaClient } from "@/generated/prisma/client";
import { createSqliteAdapter } from "@/shared/api/sqliteAdapter";
import { digest } from "@/shared/api/customerSession";

export async function storefrontDb() {
    const dir = mkdtempSync(join(tmpdir(), "velsa-flow-"));
    const url = "file:" + join(dir, "test.db");
    const adapter = await createSqliteAdapter({ url }).connect();
    try {
        for (const entry of readdirSync("prisma/migrations", { withFileTypes: true })
            .filter((i) => i.isDirectory())
            .map((i) => i.name)
            .sort()) {
            await adapter.executeScript(
                readFileSync(join("prisma/migrations", entry, "migration.sql"), "utf8"),
            );
        }
    } finally {
        await adapter.dispose();
    }
    const db = new PrismaClient({ adapter: createSqliteAdapter({ url }) });
    const expiresAt = new Date("2040-01-01T00:00:00Z");
    const session = async (key: string, email: string) =>
        db.customerSession.create({
            data: {
                tokenHash: digest(key),
                expiresAt,
                customer: { connectOrCreate: { where: { email }, create: { email } } },
            },
        });
    const dispose = async () => {
        await db.$disconnect();
        rmSync(dir, { recursive: true, maxRetries: 3, force: true });
    };
    return { db, session, dispose };
}
