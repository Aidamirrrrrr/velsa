import "server-only";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
    prisma?: PrismaClient;
};

/**
 * Создаёт экземпляр Prisma Client с SQLite-адаптером.
 * Используется только на сервере.
 */
function createPrismaClient(): PrismaClient {
    const adapter = new PrismaBetterSqlite3({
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
