// @vitest-environment node
import {
    chmodSync,
    existsSync,
    lstatSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    symlinkSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// @ts-expect-error -- у better-sqlite3 нет деклараций типов, в тесте они не нужны.
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parse } from "yaml";

import { createBackup, restoreBackup, runCli } from "./sqlite-backup.mjs";

let root: string;
let database: string;
let directory: string;

/** Открывает базу так же, как приложение: в режиме WAL. */
function open(path = database) {
    const db = new Database(path);
    db.pragma("journal_mode = WAL");
    return db;
}

function values(path: string) {
    const db = new Database(path, { fileMustExist: true });
    try {
        return db.prepare("SELECT value FROM items ORDER BY rowid").pluck().all();
    } finally {
        db.close();
    }
}

beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "velsa-backup-"));
    database = join(root, "velsa.sqlite");
    directory = join(root, "backups");
    mkdirSync(directory, { mode: 0o700 });
    const db = open();
    db.exec("CREATE TABLE items (value TEXT NOT NULL)");
    db.prepare("INSERT INTO items VALUES (?)").run("первый");
    db.close();
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("createBackup", () => {
    it("включает записи из WAL при открытом соединении приложения", async () => {
        const app = open();
        app.pragma("wal_autocheckpoint = 0");
        app.prepare("INSERT INTO items VALUES (?)").run("из журнала");

        const name = await createBackup({ database, directory });
        app.close();

        expect(values(join(directory, name))).toEqual(["первый", "из журнала"]);
        expect(readdirSync(directory)).toEqual([name]);
    });

    it("хранит заданное число копий и не трогает чужие файлы", async () => {
        writeFileSync(join(directory, "manual.sqlite"), "чужой файл");
        const names = [];
        for (const day of [1, 2, 3]) {
            const now = new Date(Date.UTC(2026, 0, day));
            names.push(await createBackup({ database, directory, keep: 2, now }));
        }

        expect(readdirSync(directory).sort()).toEqual(["manual.sqlite", names[1], names[2]].sort());
    });

    it("не оставляет файлов после неудачной проверки", async () => {
        const db = open();
        db.pragma("foreign_keys = OFF");
        db.exec(
            "CREATE TABLE parent (id INTEGER PRIMARY KEY);" +
                "CREATE TABLE child (parent INTEGER REFERENCES parent(id));" +
                "INSERT INTO child VALUES (1)",
        );
        db.close();

        await expect(createBackup({ database, directory })).rejects.toThrow("проверку");
        expect(readdirSync(directory)).toEqual([]);
    });

    it.skipIf(process.platform === "win32")(
        "сохраняет приватный режим файла при обычном umask",
        async () => {
            // The fixture stays inside an owner-only temporary directory.
            const before = process.umask(0o022);
            try {
                const name = await createBackup({ database, directory });
                expect(statSync(join(directory, name)).mode & 0o777).toBe(0o600);
            } finally {
                process.umask(before);
            }
        },
    );

    it.skipIf(process.platform === "win32")("отклоняет непригодный каталог копий", async () => {
        chmodSync(directory, 0o755);
        await expect(createBackup({ database, directory })).rejects.toThrow("0700");
        expect(readdirSync(directory)).toEqual([]);
    });

    it("не создаёт пустую базу, если исходного файла нет", async () => {
        const missing = join(root, "нет.sqlite");

        await expect(createBackup({ database: missing, directory })).rejects.toThrow();
        expect(existsSync(missing)).toBe(false);
        expect(readdirSync(directory)).toEqual([]);
    });

    it.each([0, -1, 1.5, Number.NaN])("отклоняет число копий %s", async (keep) => {
        await expect(createBackup({ database, directory, keep })).rejects.toThrow("копий");
    });

    it("выполняет одновременные запуски без потери копий", async () => {
        const names = await Promise.all([
            createBackup({ database, directory }),
            createBackup({ database, directory }),
        ]);

        expect(readdirSync(directory).sort()).toEqual(names.sort());
    });
});

describe("restoreBackup", () => {
    it("возвращает данные копии и сохраняет прежнее состояние", async () => {
        const name = await createBackup({ database, directory });
        const db = open();
        db.prepare("INSERT INTO items VALUES (?)").run("после копии");
        db.close();

        const previous = await restoreBackup({ database, directory, name });

        expect(values(database)).toEqual(["первый"]);
        expect(values(join(directory, previous!))).toEqual(["первый", "после копии"]);
    });

    it("не удаляет сохранённое прежнее состояние при очистке старых копий", async () => {
        const name = await createBackup({ database, directory });
        const previous = await restoreBackup({ database, directory, name });

        await createBackup({ database, directory, keep: 1 });

        expect(readdirSync(directory)).toContain(previous);
    });

    it("восстанавливает отсутствующую базу", async () => {
        const name = await createBackup({ database, directory });
        rmSync(database);

        await expect(restoreBackup({ database, directory, name })).resolves.toBeNull();
        expect(values(database)).toEqual(["первый"]);
    });

    it("откладывает повреждённую базу и восстанавливает копию", async () => {
        const name = await createBackup({ database, directory });
        writeFileSync(database, "повреждено".repeat(500));

        const previous = await restoreBackup({ database, directory, name });

        expect(previous).toMatch(/^damaged-/);
        expect(readFileSync(join(directory, previous!), "utf8")).toContain("повреждено");
        expect(values(database)).toEqual(["первый"]);
    });

    it.skipIf(process.platform === "win32")(
        "не восстанавливает из ссылки и не считает её своей копией",
        async () => {
            const genuine = await createBackup({ database, directory });
            const alias = "velsa-20260101T000000000Z-11111111.sqlite";
            symlinkSync(join(directory, genuine), join(directory, alias));
            await expect(restoreBackup({ database, directory, name: alias })).rejects.toThrow(
                "Копия не найдена",
            );
            expect(values(database)).toEqual(["первый"]);
            await createBackup({ database, directory, keep: 1 });
            expect(lstatSync(join(directory, alias)).isSymbolicLink()).toBe(true);
        },
    );

    it("не меняет базу, если копия повреждена", async () => {
        const name = await createBackup({ database, directory });
        writeFileSync(join(directory, name), "мусор".repeat(500));

        await expect(restoreBackup({ database, directory, name })).rejects.toThrow();
        expect(values(database)).toEqual(["первый"]);
        expect(readdirSync(directory)).toEqual([name]);
    });

    it.each(["../velsa.sqlite", "manual.sqlite", ""])("отклоняет имя %j", async (name) => {
        await expect(restoreBackup({ database, directory, name })).rejects.toThrow("Имя копии");
    });
});

describe("runCli", () => {
    const env = () => ({
        DATABASE_URL: "file:" + database,
        BACKUP_DIR: directory,
    });

    it("требует подтверждения для восстановления", async () => {
        const name = await runCli(["backup"], env());

        await expect(runCli(["restore", name], env())).rejects.toThrow("--confirm");
        await expect(runCli(["restore", name, "--confirm"], env())).resolves.toContain(
            "восстановлена",
        );
    });

    it.each([[[]], [["drop"]], [["backup", "extra"]]])("отклоняет аргументы %j", async (args) => {
        await expect(runCli(args, env())).rejects.toThrow("Использование");
    });

    it("требует абсолютный путь к файлу SQLite", async () => {
        await expect(runCli(["backup"], { BACKUP_DIR: directory })).rejects.toThrow("DATABASE_URL");
        await expect(
            runCli(["backup"], { ...env(), DATABASE_URL: "file:relative.sqlite" }),
        ).rejects.toThrow("DATABASE_URL");
    });
});

describe("compose.backup.yaml", () => {
    it("берёт тот же том базы и не запускается вместе с приложением", () => {
        const { services, volumes } = parse(readFileSync("compose.backup.yaml", "utf8"));

        expect(services.backup.profiles).toEqual(["ops"]);
        expect(services.backup.network_mode).toBe("none");
        expect(services.backup.build.target).toBe("migration");
        expect(services.backup.volumes).toContain("sqlite-data:/data");
        expect(services.backup.volumes).toContain("sqlite-backups:/snapshot");
        expect(services.backup.volumes).toContain("./scripts/ops:/app/ops:ro");
        expect(Object.keys(volumes)).toEqual(["sqlite-backups"]);
    });
});
