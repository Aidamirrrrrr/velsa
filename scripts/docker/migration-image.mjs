import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { RehearsalError, requireCheck } from "../release/checks.mjs";
import { command, localEngine, source } from "../release/docker.mjs";
import { expectedInputs } from "./migration-probe.mjs";

const docker = (args, stage, input) => command("docker", args, stage, input);
const positive = (value) => Number.isSafeInteger(value) && value > 0;
const digest = (value) => /^[a-f0-9]{64}$/.test(value);

export function validateImage(image, sha, role, run) {
    requireCheck(
        /^[a-f0-9]{40}$/.test(sha) &&
            image.sha === sha &&
            image.role === role &&
            image.run === run &&
            image.user === "node" &&
            /^sha256:[a-f0-9]{64}$/.test(image.id) &&
            positive(image.bytes),
        "проверка ID, меток и пользователя",
    );
}

/** Время — наблюдение, а не условие успешной проверки. ID миграций уникальны для каждой новой БД. */
export function compare(full, compact, contract) {
    requireCheck(
        full.id !== compact.id &&
            full.role === "migration-full" &&
            compact.role === "migration" &&
            full.sha === compact.sha &&
            full.run === compact.run,
        "разные цели одного коммита",
    );
    for (const result of [full, compact]) {
        const { schema, history, journal, ...actual } = result.probe;
        requireCheck(
            [schema, history, journal].every(digest) && isDeepStrictEqual(actual, contract),
            "файлы, зависимости и журнал",
        );
        requireCheck(
            [result.bytes, result.archiveBytes, result.buildMs, result.exportMs].every(positive),
            "метрики сборки",
        );
    }
    requireCheck(
        full.probe.schema === compact.probe.schema && full.probe.history === compact.probe.history,
        "эквивалентность баз",
    );
    requireCheck(
        compact.bytes < full.bytes && compact.archiveBytes < full.archiveBytes,
        "уменьшение образа и экспорта",
    );
}

function validateMigrations(image, script) {
    const volume = "velsa-compare-" + image.run + "-" + image.role;
    docker(
        ["volume", "create", "--label", "dev.velsa.compare=" + image.run, volume],
        "создание тома",
    );
    const owner = docker(
        ["volume", "inspect", "--format", '{{index .Labels "dev.velsa.compare"}}', volume],
        "метка тома",
    );
    requireCheck(owner === image.run, "принадлежность тома");
    try {
        const args = [
            "run",
            "--rm",
            "--network",
            "none",
            "--pull",
            "never",
            "--env",
            "DATABASE_URL=file:/data/velsa.sqlite",
            "--mount",
            "type=volume,source=" + volume + ",target=/data",
        ];
        const apply = () => {
            docker([...args, image.id], "применение миграций");
            const code =
                script +
                "\nconsole.log(JSON.stringify(probe(" +
                (image.role === "migration") +
                ")));";
            return JSON.parse(
                docker(
                    [...args, "-i", image.id, "node", "--input-type=module", "-"],
                    "проверка SQLite",
                    code,
                ),
            );
        };
        const before = apply();
        requireCheck(isDeepStrictEqual(before, apply()), "повторная миграция без изменений");
        return before;
    } finally {
        docker(["volume", "rm", volume], "очистка проверенного тома");
    }
}

function measure(role, sha, run, context, folder) {
    const tag = "velsa-compare-" + run + ":" + role;
    const start = performance.now();
    docker(
        [
            "build",
            "--load",
            "--no-cache",
            "--quiet",
            "--tag",
            tag,
            "--target",
            role,
            "--label",
            "dev.velsa.compare=" + run,
            "--label",
            "dev.velsa.role=" + role,
            "--label",
            "org.opencontainers.image.revision=" + sha,
            context,
        ],
        "сборка " + role,
    );
    const buildMs = Math.ceil(performance.now() - start);
    const format =
        '{{.Id}} {{.Size}} {{.Config.User}} {{index .Config.Labels "org.opencontainers.image.revision"}} {{index .Config.Labels "dev.velsa.role"}} {{index .Config.Labels "dev.velsa.compare"}}';
    const [id, size, user, revision, target, owner] = docker(
        ["image", "inspect", "--format", format, tag],
        "чтение метрик",
    ).split(" ");
    requireCheck(/^sha256:[a-f0-9]{64}$/.test(id) && owner === run, "принадлежность образа");
    try {
        const image = {
            id,
            role: target,
            bytes: Number(size),
            sha: revision,
            run: owner,
            user,
            buildMs,
        };
        validateImage(image, sha, role, run);
        const archive = join(folder, role + ".tar");
        const started = performance.now();
        docker(["image", "save", "--output", archive, id], "экспорт " + role);
        const exportMs = Math.ceil(performance.now() - started);
        const archiveBytes = statSync(archive).size;
        rmSync(archive);
        const script = readFileSync(join(context, "scripts/docker/migration-probe.mjs"), "utf8");
        const probe = validateMigrations(image, script);
        return { ...image, archiveBytes, exportMs, probe };
    } finally {
        docker(["image", "rm", id], "очистка проверенного образа");
    }
}

function main() {
    const sha = command("git", ["rev-parse", "HEAD"], "чтение SHA");
    requireCheck(/^[a-f0-9]{40}$/.test(sha) && process.env.MIGRATION_SHA === sha, "MIGRATION_SHA");
    localEngine();
    const folder = mkdtempSync(join(tmpdir(), "velsa-compare-"));
    try {
        const context = source(sha, folder);
        const contract = expectedInputs(context);
        const run = randomUUID();
        const full = measure("migration-full", sha, run, context, folder);
        const compact = measure("migration", sha, run, context, folder);
        compare(full, compact, contract);
        // В stdout попадают только проверенные метрики. Образы и файлы SQLite не публикуются.
        for (const { role, id, bytes, archiveBytes, buildMs, exportMs } of [full, compact])
            console.log(
                JSON.stringify({
                    sha,
                    role,
                    id,
                    bytes,
                    archiveBytes,
                    buildMs,
                    exportMs,
                    migrations: contract.migrations,
                }),
            );
    } finally {
        rmSync(folder, { recursive: true, force: true });
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try {
        main();
    } catch (error) {
        console.error(
            "Сравнение не пройдено:",
            error instanceof RehearsalError ? error.message : "непредвиденная ошибка",
        );
        process.exitCode = 1;
    }
}
