// @vitest-environment node
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it, vi } from "vitest";

import {
    AFTER,
    BEFORE,
    checkArchive,
    checksum,
    configuration,
    rehearse,
    verifyHttp,
    verifyPair,
} from "./checks.mjs";
import { control } from "./database.mjs";
import { command } from "./docker.mjs";

const head = "1".repeat(40);
const parent = "2".repeat(40);
const origin = "https://velsa.example";
const env = {
    RELEASE_SHA: head,
    DATABASE_URL: "file:/data/velsa.sqlite",
    NEXT_PUBLIC_SITE_URL: origin,
};
const pair = {
    sha: head,
    runner: "sha256:" + "a".repeat(64),
    migration: "sha256:" + "b".repeat(64),
};

describe("проверка релизной пары до запуска", () => {
    it("использует только предусмотренные параметры", () => {
        expect(configuration({ ...env, OTHER: "hidden" }, head, parent)).toEqual({
            head,
            parent,
            origin,
            database: env.DATABASE_URL,
        });
    });

    it.each([
        { RELEASE_SHA: parent },
        { NEXT_PUBLIC_SITE_URL: "http://velsa.example" },
        { NEXT_PUBLIC_SITE_URL: "https://user:hidden@velsa.example" },
        { NEXT_PUBLIC_SITE_URL: "https://velsa.example/path" },
        { NEXT_PUBLIC_SITE_URL: "https://velsa.example/?secret=hidden" },
        { NEXT_PUBLIC_SITE_URL: "https://127.0.0.1" },
        { NEXT_PUBLIC_SITE_URL: "https://localhost" },
        { DATABASE_URL: "file:./prisma/dev.db" },
        { DATABASE_URL: "file:/data/../secret.sqlite" },
    ])("не печатает ошибочные входные значения (%#)", (bad) => {
        expect(() => configuration({ ...env, ...bad }, head, parent)).toThrow(
            /^(RELEASE_SHA|DATABASE_URL|NEXT_PUBLIC_SITE_URL)$/,
        );
    });

    it("не выводит в диагностике stderr дочернего процесса", () => {
        expect(() =>
            command(process.execPath, ["-e", "throw Error('hidden')"], "проверка"),
        ).toThrow(/^проверка$/);
    });

    it("отклоняет чужую ревизию, повтор одного ID, подмену роли или тега", () => {
        const inspect = (id: string) => ({
            id,
            sha: head,
            role: id === pair.runner ? "runner" : "migration",
        });
        expect(() => verifyPair(pair, head, inspect)).not.toThrow();
        expect(() => verifyPair(pair, parent, inspect)).toThrow();
        expect(() => verifyPair({ ...pair, runner: pair.migration }, head, inspect)).toThrow();
        expect(() => verifyPair({ ...pair, runner: "latest" }, head, inspect)).toThrow();
        expect(() =>
            verifyPair(pair, head, (id: string) => ({ ...inspect(id), role: "runner" })),
        ).toThrow();
        expect(() =>
            verifyPair(pair, head, (id: string) => ({ ...inspect(id), sha: parent })),
        ).toThrow();
        expect(() =>
            verifyPair(pair, head, (id: string) => ({ ...inspect(id), id: pair.migration })),
        ).toThrow();
    });

    it("отклоняет изменение байта сохранённого архива", async () => {
        const directory = mkdtempSync(join(tmpdir(), "velsa-digest-"));
        try {
            const file = join(directory, "images.tar");
            writeFileSync(file, Buffer.from([1, 2, 3]));
            const expected = await checksum(file);
            await checkArchive(file, expected);
            writeFileSync(file, Buffer.from([1, 2, 4]));
            await expect(checkArchive(file, expected)).rejects.toThrow("контрольная сумма");
        } finally {
            rmSync(directory, { recursive: true, force: true });
        }
    });
});

describe("контроль обновления и отказа", () => {
    const probe = {
        home: 200,
        sitemap: origin + "/sitemap.xml",
        items: [{ id: "release-probe", name: BEFORE }],
        previous: 1,
    };
    it("проверяет данные, а не только HTTP 200", () => {
        expect(verifyHttp(probe, origin).name).toBe(BEFORE);
        for (const bad of [
            { home: 503 },
            { sitemap: "http://localhost:3000/sitemap.xml" },
            { items: [] },
            { items: [{ id: "another" }] },
        ]) {
            expect(() => verifyHttp({ ...probe, ...bad }, origin)).toThrow();
        }
    });

    function fake() {
        let modified = false;
        return {
            migrate: vi.fn(),
            db: vi.fn((action: string) => {
                if (action === "modify") modified = true;
                if (action === "restore") modified = false;
                return "journal";
            }),
            read: vi.fn(() =>
                modified ? { name: AFTER, previous: 0 } : { name: BEFORE, previous: 1 },
            ),
        };
    }

    it("применяет миграции дважды, возвращает прежний образ и новый том", async () => {
        const driver = fake();
        await expect(rehearse(driver)).resolves.toMatchObject({ recovery: "passed" });
        expect(driver.migrate.mock.calls).toEqual([
            ["previous", "live"],
            ["candidate", "live"],
            ["candidate", "live"],
        ]);
        expect(driver.read).toHaveBeenLastCalledWith("previous", "restored");
        expect(driver.db).toHaveBeenCalledWith("backup", "live");
        expect(driver.db).toHaveBeenCalledWith("restore", "restored");
    });

    it("не выдаёт отчёт при нестабильных миграциях", async () => {
        const driver = fake();
        driver.db.mockImplementation((step: string) =>
            step === "journal" ? String(driver.db.mock.calls.length) : "ok",
        );
        await expect(rehearse(driver)).rejects.toThrow("повторное применение");
    });

    it("не принимает ошибку HTTP за ожидаемый отказ", async () => {
        const driver = fake();
        driver.read
            .mockImplementationOnce(() => ({ name: BEFORE, previous: 1 }))
            .mockImplementationOnce(() => ({ name: BEFORE, previous: 1 }))
            .mockImplementationOnce(() => {
                throw new Error("HTTP 500");
            });
        await expect(rehearse(driver)).rejects.toThrow("HTTP 500");
    });

    it("не выдаёт отчёт при неудачном восстановлении", async () => {
        const driver = fake();
        driver.db.mockImplementation((step: string) => {
            if (step === "modify") driver.read.mockReturnValue({ name: AFTER, previous: 0 });
            return "journal";
        });
        await expect(rehearse(driver)).rejects.toThrow("проверка отката");
    });
});

describe("SQLite Online Backup на схеме проекта", () => {
    it("сохраняет незакрытый WAL, восстанавливает в новый файл и не затирает существующий", async () => {
        const directory = mkdtempSync(join(tmpdir(), "velsa-snapshot-"));
        try {
            const live = join(directory, "live.sqlite");
            const saved = join(directory, "snapshot.sqlite");
            const restored = join(directory, "restored.sqlite");
            const db = new DatabaseSync(live);
            try {
                for (const folder of readdirSync("prisma/migrations", { withFileTypes: true })
                    .filter((entry) => entry.isDirectory())
                    .map((entry) => entry.name)
                    .sort()) {
                    db.exec(
                        readFileSync(join("prisma/migrations", folder, "migration.sql"), "utf8"),
                    );
                }
            } finally {
                db.close();
            }
            const run = (action: string, file = live) =>
                control(action, file, saved, BEFORE, AFTER);
            await run("prepare");
            await run("backup");
            await run("modify");
            await expect(run("restore")).rejects.toThrow("уже есть");
            await run("restore", restored);
            for (const [path, name, price] of [
                [live, AFTER, 102],
                [restored, BEFORE, 101],
            ] as const) {
                const check = new DatabaseSync(path, { readOnly: true });
                try {
                    expect(
                        check
                            .prepare("SELECT name,price FROM products WHERE id='release-probe'")
                            .get(),
                    ).toEqual({ name, price });
                } finally {
                    check.close();
                }
            }
            writeFileSync(saved, "invalid database");
            await expect(run("restore", join(directory, "rejected.sqlite"))).rejects.toThrow();
        } finally {
            rmSync(directory, { recursive: true, force: true });
        }
    });
});
