import "server-only";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

/**
 * Сколько соединение по умолчанию ждёт снятия чужой блокировки, мс.
 * После этого SQLite возвращает `SQLITE_BUSY`.
 */
export const DEFAULT_SQLITE_BUSY_TIMEOUT_MS = 5000;

/**
 * PRAGMA, которые выполняются для каждого нового соединения.
 * WAL позволяет читать, пока идёт запись; режим сохраняется в файле базы,
 * поэтому повторная установка безопасна.
 */
const CONNECTION_PRAGMAS = "PRAGMA journal_mode = WAL;";

export type SqliteAdapterOptions = {
    /** Строка подключения вида `file:./prisma/dev.db`. */
    url: string;
    /** Сколько ждать снятия чужой блокировки до ошибки `SQLITE_BUSY`, мс. */
    busyTimeoutMs?: number;
};

/**
 * Фабрика адаптера, которая настраивает каждое новое соединение
 * до первого запроса Prisma.
 */
class ConfiguredSqliteAdapterFactory extends PrismaBetterSqlite3 {
    override async connect() {
        const adapter = await super.connect();
        await adapter.executeScript(CONNECTION_PRAGMAS);
        return adapter;
    }
}

/**
 * Создаёт адаптер Prisma для SQLite с режимом WAL и `busy_timeout`.
 * Используется только на сервере.
 *
 * @throws {RangeError} если `busyTimeoutMs` не целое неотрицательное число.
 */
export function createSqliteAdapter({
    url,
    busyTimeoutMs = DEFAULT_SQLITE_BUSY_TIMEOUT_MS,
}: SqliteAdapterOptions): PrismaBetterSqlite3 {
    if (!Number.isInteger(busyTimeoutMs) || busyTimeoutMs < 0) {
        throw new RangeError("busyTimeoutMs должен быть целым неотрицательным числом");
    }

    return new ConfiguredSqliteAdapterFactory({ url, timeout: busyTimeoutMs });
}
