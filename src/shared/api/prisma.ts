import "server-only";

import { PrismaClient } from "@/generated/prisma/client";

import { createSqliteAdapter } from "./sqliteAdapter";

const globalForPrisma = globalThis as unknown as {
    prisma?: PrismaClient;
};

/**
 * Создаёт экземпляр Prisma Client с SQLite-адаптером:
 * режим WAL и `busy_timeout` задаются при подключении.
 * Используется только на сервере.
 */
function createPrismaClient(): PrismaClient {
    const adapter = createSqliteAdapter({
        url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
    });

    return new PrismaClient({ adapter });
}

/**
 * Единый экземпляр Prisma Client.
 * В режиме разработки переиспользуется между горячими перезагрузками,
 * чтобы не плодить подключения к базе.
 */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}
