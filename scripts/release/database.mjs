import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import Database from "better-sqlite3";

function verify(db) {
    if (
        db.pragma("integrity_check", { simple: true }) !== "ok" ||
        db.pragma("foreign_key_check").length
    ) {
        throw new Error("Целостность SQLite");
    }
}

/** Только новая копия. Не подменяем файл работающей базы и не копируем SQLite мимо WAL. */
async function copy(db, destination) {
    if (existsSync(destination)) throw new Error("Целевой файл уже есть");
    verify(db);
    await db.backup(destination);
    const saved = new Database(destination, { fileMustExist: true });
    try {
        // Отдельно переносимый снимок не должен зависеть от наличия -wal или -shm.
        saved.pragma("journal_mode = DELETE");
        verify(saved);
    } finally {
        saved.close();
    }
}

function journal(db) {
    const rows = db
        .prepare(
            'SELECT id, migration_name, checksum, finished_at FROM "_prisma_migrations" WHERE rolled_back_at IS NULL ORDER BY id',
        )
        .all();
    if (!rows.length || rows.some((row) => !row.finished_at))
        throw new Error("Незавершённая миграция");
    return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}

/** Исполняется в образе миграций, без доступа к файлам хоста. */
export async function control(action, database, snapshot, before, after) {
    const restore = action === "restore";
    const db = new Database(restore ? snapshot : database, {
        fileMustExist: true,
        readonly: restore,
    });
    try {
        switch (action) {
            case "prepare":
                db.transaction(() => {
                    db.prepare(
                        "INSERT INTO categories (id, slug, name, updatedAt) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
                    ).run("release", "release", "Velsa");
                    db.prepare(
                        "INSERT INTO products (id, slug, name, price, categoryId, updatedAt) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)",
                    ).run("release-probe", "release-probe", before, 100, "release");
                })();
                break;
            case "backup":
                db.pragma("journal_mode = WAL");
                db.pragma("wal_autocheckpoint = 0");
                // Пока соединение открыто, последняя запись находится в журнале WAL.
                db.prepare("UPDATE products SET price = 101 WHERE id = ?").run("release-probe");
                await copy(db, snapshot);
                break;
            case "journal":
                verify(db);
                return journal(db);
            case "modify":
                db.prepare("UPDATE products SET name = ?, price = 102 WHERE id = ?").run(
                    after,
                    "release-probe",
                );
                break;
            case "restore": {
                const record = db
                    .prepare("SELECT name, price FROM products WHERE id = ?")
                    .get("release-probe");
                if (record?.name !== before || record.price !== 101)
                    throw new Error("Неверный снимок");
                await copy(db, database);
                break;
            }
            default:
                throw new Error("Неизвестная операция");
        }
        return "ok";
    } finally {
        db.close();
    }
}
