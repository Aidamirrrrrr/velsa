import { randomUUID } from "node:crypto";
import { copyFileSync, existsSync, linkSync, readdirSync, rmSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import Database from "better-sqlite3";

/*
 * Резервная копия и восстановление SQLite. Запускается в образе миграций:
 * только Node.js и better-sqlite3, без кода приложения.
 */

const DEFAULT_KEEP = 14;
const STAMP = "\\d{8}T\\d{9}Z-[a-f0-9]{8}\\.sqlite$";
/** Очередные копии: только они участвуют в удалении старых. */
const ROTATED = new RegExp("^velsa-" + STAMP);
/** Всё, из чего можно восстановиться. */
const RESTORABLE = new RegExp("^(?:velsa|before-restore)-" + STAMP);

function fileName(prefix, now) {
    const stamp = now.toISOString().replace(/[-:.]/g, "");
    return `${prefix}-${stamp}-${randomUUID().slice(0, 8)}.sqlite`;
}

function isSound(path) {
    let db;
    try {
        db = new Database(path, { fileMustExist: true });
        return (
            db.pragma("integrity_check", { simple: true }) === "ok" &&
            db.pragma("foreign_key_check").length === 0
        );
    } catch (error) {
        // Занятая база исправна, но недоступна: это не повод считать её повреждённой.
        if (/^SQLITE_(CORRUPT|NOTADB)/.test(error.code)) return false;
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
    try {
        await source.backup(partial);
        const saved = new Database(partial, { fileMustExist: true });
        try {
            // Перенесённый на другой сервер файл не должен зависеть от -wal и -shm.
            saved.pragma("journal_mode = DELETE");
        } finally {
            saved.close();
        }
        if (!isSound(partial)) throw new Error("Копия не прошла проверку целостности");
        linkSync(partial, target);
    } finally {
        source.close();
        for (const suffix of ["", "-wal", "-shm"]) rmSync(partial + suffix, { force: true });
    }
}

/**
 * Копирует работающую базу и удаляет старые копии сверх `keep`.
 *
 * @returns имя созданного файла
 */
export async function createBackup({ database, directory, keep = DEFAULT_KEEP, now = new Date() }) {
    if (!Number.isInteger(keep) || keep < 1) {
        throw new Error("Число хранимых копий должно быть целым и не меньше 1");
    }
    const name = fileName("velsa", now);
    await snapshot(database, directory, name);
    const outdated = readdirSync(directory)
        .filter((file) => ROTATED.test(file) && file !== name)
        .sort()
        .reverse()
        .slice(keep - 1);
    for (const file of outdated) rmSync(join(directory, file), { force: true });
    return name;
}

/** Сохраняет то, что сейчас лежит на месте базы, перед заменой. */
async function preserve(database, directory, now) {
    if (!existsSync(database)) return null;
    if (isSound(database)) {
        const name = fileName("before-restore", now);
        await snapshot(database, directory, name);
        return name;
    }
    // Повреждённый файл нельзя прочитать через SQLite: откладываем его как есть.
    const name = fileName("damaged", now);
    for (const suffix of ["", "-wal", "-shm"]) {
        if (!existsSync(database + suffix)) continue;
        copyFileSync(database + suffix, join(directory, name + suffix));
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
    const path = join(directory, name);
    if (!existsSync(path) || !isSound(path)) {
        throw new Error("Копия не найдена или не прошла проверку целостности");
    }
    const previous = await preserve(database, directory, now);
    const source = new Database(path, { fileMustExist: true, readonly: true });
    try {
        // Backup API пишет под блокировками SQLite, а не подменяет файл.
        await source.backup(database);
    } finally {
        source.close();
    }
    if (!isSound(database)) throw new Error("Восстановленная база не прошла проверку");
    return previous;
}

const USAGE = "Использование: backup | restore <имя копии> --confirm";

/** Разбирает команду и возвращает строку для вывода. */
export async function runCli(args, env) {
    const [command, name, flag] = args;
    const isBackup = command === "backup" && args.length === 1;
    const isRestore = command === "restore" && args.length >= 2 && args.length <= 3;
    if (!isBackup && !isRestore) throw new Error(USAGE);

    const database = /^file:(.+)$/.exec(env.DATABASE_URL ?? "")?.[1];
    if (!database) throw new Error("DATABASE_URL должен быть вида file:/путь/к/базе");
    const directory = env.BACKUP_DIR;
    if (!directory) throw new Error("Не задан BACKUP_DIR");

    if (isBackup) {
        const keep = env.BACKUP_KEEP ? Number(env.BACKUP_KEEP) : DEFAULT_KEEP;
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
