// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { compare, validateImage } from "./migration-image.mjs";
import { expectedInputs, readDatabase } from "./migration-probe.mjs";

const sha = "a".repeat(40);
const run = "fixture";
const contract = expectedInputs(process.cwd());
const base = "sha256:" + "b".repeat(64);
const compact = {
    id: "sha256:" + "c".repeat(64),
    sha,
    role: "migration",
    run,
    user: "node",
    bytes: 600,
    archiveBytes: 300,
    buildMs: 800,
    exportMs: 70,
    probe: {
        ...contract,
        schema: "d".repeat(64),
        history: "e".repeat(64),
        journal: "f".repeat(64),
    },
};
const full = {
    ...compact,
    id: base,
    role: "migration-full",
    bytes: 1000,
    archiveBytes: 500,
    probe: { ...compact.probe, journal: "1".repeat(64) },
};

describe("Упаковка мигратора", () => {
    it("исключает вложенные локальные БД и их журналы из контекста", () => {
        const ignore = readFileSync(".dockerignore", "utf8").split("\n");
        for (const extension of ["db", "sqlite", "sqlite3"]) {
            expect(ignore).toContain("**/*." + extension);
            expect(ignore).toContain("**/*." + extension + "-*");
        }
    });
    it("читает журнал нативным драйвером, проверяет повтор и отказывается от незавершённой миграции", () => {
        const folder = mkdtempSync(join(tmpdir(), "migration-test-"));
        const path = join(folder, "test.sqlite");
        const db = new DatabaseSync(path);
        try {
            db.exec(
                "CREATE TABLE products (id INTEGER PRIMARY KEY); CREATE TABLE _prisma_migrations(id TEXT, migration_name TEXT, checksum TEXT, finished_at INTEGER, rolled_back_at INTEGER)",
            );
            const insert = db.prepare("INSERT INTO _prisma_migrations VALUES (?,?,?,1,NULL)");
            for (let n = 0; n < contract.migrations; n++)
                insert.run(String(n), "migration-" + n, "hash-" + n);
            const original = readDatabase(process.cwd(), path);
            expect(original).toMatchObject(contract);
            expect(readDatabase(process.cwd(), path)).toEqual(original);
            db.exec("UPDATE _prisma_migrations SET id='changed' WHERE id='0'");
            const changed = readDatabase(process.cwd(), path);
            expect(changed.journal).not.toBe(original.journal);
            expect(changed.history).toBe(original.history);
            db.exec("UPDATE _prisma_migrations SET finished_at=NULL");
            expect(() => readDatabase(process.cwd(), path)).toThrow();
        } finally {
            db.close();
            rmSync(folder, { recursive: true, force: true });
        }
    });

    it("сохраняет отдельные цели, недоступную сеть при сокращении и команду по умолчанию", () => {
        const recipe = readFileSync("Dockerfile", "utf8");
        expect(recipe).toContain("FROM deps AS migration-full");
        expect(recipe).toContain("RUN --network=none");
        const migration = recipe.split("FROM base AS migration\n")[1]?.split("\nFROM ")[0];
        expect(migration).toContain("COPY --from=migration-deps");
        expect(migration).toContain("USER node");
        expect(migration).toContain('CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]');
        expect(migration).not.toContain("COPY . .");
    });

    it("привязывает роли, версии, конфигурацию и журнал к проверенному SHA", () => {
        expect(contract.migrations).toBeGreaterThan(0);
        expect(contract.versions).toHaveProperty("@prisma/engines");
        expect(validateImage(compact, sha, "migration", run)).toBeUndefined();
        for (const patch of [
            { id: "latest" },
            { sha: "b".repeat(40) },
            { run: "other" },
            { role: "runner" },
            { user: "root" },
            { bytes: 0 },
        ])
            expect(() => validateImage({ ...compact, ...patch }, sha, "migration", run)).toThrow();
    });

    it("не объявляет разницу во времени гарантированным выигрышем", () => {
        const slower = { ...compact, buildMs: 900 };
        expect(() => compare(full, slower, contract)).not.toThrow();
        for (const patch of [
            { id: base },
            { bytes: 1000 },
            { archiveBytes: 600 },
            { exportMs: NaN },
            { buildMs: 0 },
        ])
            expect(() => compare(full, { ...compact, ...patch }, contract)).toThrow();
    });

    it("отвергает пропуск схемы, изменение зависимости и разные результаты миграций", () => {
        for (const patch of [
            { inputs: "a".repeat(64) },
            { versions: {} },
            { migrations: 0 },
            { history: "7".repeat(64) },
            { schema: "9".repeat(64) },
        ]) {
            expect(() =>
                compare(full, { ...compact, probe: { ...compact.probe, ...patch } }, contract),
            ).toThrow();
        }
    });
});
