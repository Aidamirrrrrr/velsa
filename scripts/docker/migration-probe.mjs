import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";

const packages = ["prisma", "@prisma/engines", "better-sqlite3", "dotenv"];
const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function inputs(root) {
    const paths = readdirSync(join(root, "prisma"), { recursive: true, withFileTypes: true })
        .filter(
            (entry) =>
                entry.isFile() && /(?:\.prisma|\.sql|migration_lock\.toml)$/.test(entry.name),
        )
        .map((entry) => relative(root, join(entry.parentPath, entry.name)));
    const migrations = paths.filter((path) => path.endsWith("/migration.sql")).length;
    if (!migrations || !paths.some((path) => path.endsWith(".prisma")))
        throw new Error("Нет схем или миграций");
    paths.push("prisma.config.ts");
    return {
        migrations,
        inputs: hash(paths.sort().map((path) => [path, readFileSync(join(root, path), "utf8")])),
    };
}

export function expectedInputs(root) {
    const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
    const versions = Object.fromEntries(
        packages.map((name) => [name, lock.packages["node_modules/" + name].version]),
    );
    return { ...inputs(root), versions };
}

/** Выполняется в образе через stdin, не требует включать диагностический код в мигратор. */
export function probe(compact) {
    const root = process.cwd();
    if (process.getuid() === 0 || process.env.DATABASE_URL !== "file:/data/velsa.sqlite")
        throw new Error("Пользователь или путь");
    if (compact) {
        const allowed = new Set(["node_modules", "prisma", "prisma.config.ts", "package.json"]);
        const excluded = [
            "next",
            "@playwright/test",
            "@lhci/cli",
            "@fission-ai/openspec",
            "vitest",
            "eslint",
            "typescript",
        ];
        if (
            readdirSync(root).some((path) => !allowed.has(path)) ||
            excluded.some((name) => existsSync(join(root, "node_modules", name))) ||
            existsSync("prisma/seed.ts")
        )
            throw new Error("Лишние файлы");
    }
    return readDatabase(root, "/data/velsa.sqlite");
}

export function readDatabase(root, path) {
    const deps = Object.fromEntries(
        packages.map((name) => [
            name,
            JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8"))
                .version,
        ]),
    );
    const Database = createRequire(join(root, "package.json"))("better-sqlite3");
    const db = new Database(path, { readonly: true, fileMustExist: true });
    try {
        const files = inputs(root);
        const rows = db
            .prepare(
                "SELECT id, migration_name, checksum, finished_at, rolled_back_at FROM _prisma_migrations ORDER BY migration_name",
            )
            .all();
        if (
            db.pragma("integrity_check", { simple: true }) !== "ok" ||
            db.pragma("foreign_key_check").length ||
            rows.length !== files.migrations ||
            rows.some((row) => row.finished_at == null || row.rolled_back_at != null) ||
            db.prepare("SELECT 1 FROM products LIMIT 1").get()
        )
            throw new Error("Целостность или состояние миграций");
        const schema = db
            .prepare(
                "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name",
            )
            .all();
        return {
            ...files,
            versions: deps,
            schema: hash(schema),
            history: hash(rows.map((row) => [row.migration_name, row.checksum])),
            journal: hash(rows),
        };
    } finally {
        db.close();
    }
}
