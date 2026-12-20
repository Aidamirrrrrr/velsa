import { randomUUID } from "node:crypto";
import {
    chmodSync,
    closeSync,
    constants,
    copyFileSync,
    existsSync,
    linkSync,
    lstatSync,
    mkdirSync,
    openSync,
    readdirSync,
    rmSync,
} from "node:fs";
import { basename, isAbsolute, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import Database from "better-sqlite3";

/*
 * Резервная копия и восстановление SQLite. Запускается в образе миграций:
 * только Node.js и better-sqlite3, без кода приложения.
 */

const DEFAULT_KEEP = 14;
// The first migration is a stable Velsa marker. Do not require the newest
// migration here: valid older snapshots must remain usable.
const INITIAL_VELSA_MIGRATION = "20261208102444_init";
const STAMP = "\\d{8}T\\d{9}Z-[a-f0-9]{8}\\.sqlite$";
/** Очередные копии: только они участвуют в удалении старых. */
const ROTATED = new RegExp("^velsa-" + STAMP);
/** Всё, из чего можно восстановиться. */
const RESTORABLE = new RegExp("^(?:velsa|before-restore)-" + STAMP);

function assertKeep(keep) {
    if (!Number.isInteger(keep) || keep < 1) {
        throw new Error("Число хранимых копий должно быть целым и не меньше 1");
    }
}

function fileName(prefix, now) {
    const stamp = now.toISOString().replace(/[-:.]/g, "");
    return `${prefix}-${stamp}-${randomUUID().slice(0, 8)}.sqlite`;
}

// POSIX deployment: the copy contains customer data. The caller on Windows
// is responsible for restricting the containing directory with an ACL.
function assertPrivateDirectory(directory) {
    if (!isAbsolute(directory)) throw new Error("Требуется абсолютный путь BACKUP_DIR");
    const info = lstatSync(directory);
    const uid = process.getuid?.();
    if (
        !info.isDirectory() ||
        (uid !== undefined && (info.uid !== uid || (info.mode & 0o777) !== 0o700))
    ) {
        throw new Error(
            "Каталог копий должен принадлежать текущему пользователю и иметь права 0700",
        );
    }
}

function isPrivateSnapshot(path) {
    try {
        const info = lstatSync(path);
        const uid = process.getuid?.();
        return (
            info.isFile() &&
            info.size > 0 &&
            info.nlink === 1 &&
            (uid === undefined || (info.uid === uid && (info.mode & 0o777) === 0o600))
        );
    } catch (error) {
        if (error?.code === "ENOENT") return false;
        throw error;
    }
}

function databaseKind(path, readonly = false) {
    let db;
    try {
        db = new Database(path, { fileMustExist: true, readonly });
        const tables = db
            .prepare(
                "SELECT name FROM sqlite_schema WHERE type = 'table' AND name IN ('categories', 'products', '_prisma_migrations')",
            )
            .all();
        if (tables.length !== 3) return "foreign";
        // Resolve known columns without retrieving any catalogue or customer row.
        db.prepare("SELECT id, slug FROM categories LIMIT 0").all();
        db.prepare("SELECT id, slug FROM products LIMIT 0").all();
        const initial = db
            .prepare(
                "SELECT 1 FROM _prisma_migrations WHERE migration_name = ? AND finished_at IS NOT NULL AND rolled_back_at IS NULL LIMIT 1",
            )
            .get(INITIAL_VELSA_MIGRATION);
        if (!initial) return "foreign";
        if (
            db.pragma("integrity_check", { simple: true }) !== "ok" ||
            db.pragma("foreign_key_check").length !== 0
        )
            return "damaged";
        return "velsa";
    } catch (error) {
        // A busy database is still healthy and is not eligible for damaged-file handling.
        if (/^SQLITE_(CORRUPT|NOTADB)/.test(error?.code)) return "damaged";
        if (error?.code === "SQLITE_ERROR" && /^no such column:/.test(error.message))
            return "foreign";
        throw error;
    } finally {
        db?.close();
    }
}

/**
 * Создаёт проверенный снимок. Итоговое имя появляется только после проверки,
 * жёсткая ссылка не перезаписывает существующий файл.
 */
async function snapshot(database, directory, name) {
    const target = join(directory, name);
    const partial = target + ".partial";
    const source = new Database(database, { fileMustExist: true });
    let ownsPartial = false;
    try {
        const fd = openSync(partial, "wx", 0o600);
        ownsPartial = true;
        closeSync(fd);
        await source.backup(partial);
        const saved = new Database(partial, { fileMustExist: true });
        try {
            // Перенесённый на другой сервер файл не должен зависеть от -wal и -shm.
            saved.pragma("journal_mode = DELETE");
        } finally {
            saved.close();
        }
        if (!isPrivateSnapshot(partial) || databaseKind(partial, true) !== "velsa") {
            throw new Error(
                "Копия не прошла проверку доступа, целостности или принадлежности Velsa",
            );
        }
        linkSync(partial, target);
    } finally {
        try {
            source.close();
        } finally {
            if (ownsPartial) {
                for (const suffix of ["", "-wal", "-shm"])
                    rmSync(partial + suffix, { force: true });
            }
        }
    }
}

/**
 * Копирует работающую базу и удаляет старые копии сверх `keep`.
 *
 * @returns имя созданного файла
 */
export async function createBackup({ database, directory, keep = DEFAULT_KEEP, now = new Date() }) {
    assertKeep(keep);
    assertPrivateDirectory(directory);
    const name = fileName("velsa", now);
    await snapshot(database, directory, name);
    const outdated = readdirSync(directory, { withFileTypes: true })
        .filter((file) => file.isFile() && ROTATED.test(file.name))
        .map((file) => file.name)
        .sort()
        .reverse()
        .slice(keep);
    for (const file of outdated) rmSync(join(directory, file), { force: true });
    if (outdated.includes(name) || !existsSync(join(directory, name))) {
        throw new Error("Новый снимок старше сохранённых по правилу BACKUP_KEEP");
    }
    return name;
}

/** Сохраняет то, что сейчас лежит на месте базы, перед заменой. */
async function preserve(database, directory, now) {
    let current;
    try {
        current = lstatSync(database);
    } catch (error) {
        if (error?.code === "ENOENT") return null;
        throw error;
    }
    if (!current.isFile() || current.nlink !== 1) {
        throw new Error("Для восстановления укажите обычный файл базы без ссылок");
    }
    const kind = databaseKind(database);
    if (kind === "foreign") {
        throw new Error("Существующий файл не является базой Velsa; восстановление отменено");
    }
    if (kind === "velsa") {
        const name = fileName("before-restore", now);
        await snapshot(database, directory, name);
        return name;
    }
    // Повреждённый файл нельзя прочитать через SQLite: откладываем его как есть.
    const name = fileName("damaged", now);
    for (const suffix of ["", "-wal", "-shm"]) {
        if (!existsSync(database + suffix)) continue;
        const target = join(directory, name + suffix);
        copyFileSync(database + suffix, target, constants.COPYFILE_EXCL);
        chmodSync(target, 0o600);
    }
    for (const suffix of ["", "-wal", "-shm"]) rmSync(database + suffix, { force: true });
    return name;
}

/**
 * Заменяет содержимое базы копией. Приложение должно быть остановлено.
 *
 * @returns имя файла с прежним состоянием или null, если базы не было
 */
export async function restoreBackup({ database, directory, name, now = new Date() }) {
    if (basename(name) !== name || !RESTORABLE.test(name)) {
        throw new Error("Имя копии должно быть файлом из каталога резервных копий");
    }
    assertPrivateDirectory(directory);
    const path = join(directory, name);
    if (!isPrivateSnapshot(path) || databaseKind(path, true) !== "velsa") {
        throw new Error(
            "Копия не найдена или не прошла проверку целостности и принадлежности Velsa",
        );
    }
    const previous = await preserve(database, directory, now);
    try {
        const source = new Database(path, { fileMustExist: true, readonly: true });
        try {
            // Backup API writes using SQLite's transaction and locks.
            await source.backup(database);
        } finally {
            source.close();
        }
        if (databaseKind(database) !== "velsa") {
            throw new Error("Восстановленная база не прошла проверку");
        }
        return previous;
    } catch (error) {
        if (!previous) throw error;
        throw new Error(`Восстановление прервано. Прежнее состояние: ${previous}`, {
            cause: error,
        });
    }
}

const USAGE = "Использование: backup | restore <имя копии> --confirm";

/** Разбирает команду и возвращает строку для вывода. */
export async function runCli(args, env) {
    const [command, name, flag] = args;
    const isBackup = command === "backup" && args.length === 1;
    const isRestore = command === "restore" && args.length >= 2 && args.length <= 3;
    if (!isBackup && !isRestore) throw new Error(USAGE);

    const database = /^file:(.+)$/.exec(env.DATABASE_URL ?? "")?.[1];
    if (!database || !isAbsolute(database)) {
        throw new Error("DATABASE_URL должен быть вида file:/абсолютный/путь/к/базе");
    }
    const directory = env.BACKUP_DIR;
    if (!directory) throw new Error("Не задан BACKUP_DIR");

    if (isBackup) {
        const keep = env.BACKUP_KEEP ? Number(env.BACKUP_KEEP) : DEFAULT_KEEP;
        assertKeep(keep);
        if (!isAbsolute(directory)) throw new Error("Требуется абсолютный путь BACKUP_DIR");
        try {
            mkdirSync(directory, { mode: 0o700 });
        } catch (error) {
            // Another backup may have created the directory; createBackup
            // verifies that it is really owned and private before writing.
            if (error?.code !== "EEXIST") throw error;
        }
        return createBackup({ database, directory, keep });
    }
    if (flag !== "--confirm") {
        throw new Error("Остановите приложение и повторите команду с --confirm");
    }
    const previous = await restoreBackup({ database, directory, name });
    return (
        `База восстановлена из ${name}. ` +
        (previous ? `Прежнее состояние: ${previous}` : "Прежней базы не было")
    );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try {
        console.log(await runCli(process.argv.slice(2), process.env));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
