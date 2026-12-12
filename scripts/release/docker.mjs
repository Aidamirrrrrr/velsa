import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AFTER, BEFORE, RehearsalError, requireCheck, verifyHttp, verifyPair } from "./checks.mjs";

/** От процессов наружу выходит только имя этапа, не их аргументы, сообщения или окружение. */
export function command(program, args, stage, input) {
    try {
        return execFileSync(program, args, {
            encoding: "utf8",
            stdio: ["pipe", "pipe", "ignore"],
            input,
            timeout: 12 * 60 * 1000,
            env: { PATH: process.env.PATH, HOME: process.env.HOME },
        }).trim();
    } catch {
        throw new RehearsalError(stage);
    }
}

export function source(sha, folder) {
    const context = join(folder, sha);
    const archive = context + ".tar";
    mkdirSync(context);
    command("git", ["archive", "--format=tar", "--output=" + archive, sha], "экспорт Git");
    command("tar", ["-xf", archive, "-C", context], "распаковка Git");
    return context;
}

function docker(args, stage, input) {
    return command("docker", args, stage, input);
}

function inspect(id) {
    const format =
        '{{.Id}} {{index .Config.Labels "org.opencontainers.image.revision"}} {{index .Config.Labels "dev.velsa.role"}}';
    const result = docker(["image", "inspect", "--format", format, id], "чтение ID образа");
    const [image, sha, role] = result.split(" ");
    return { id: image, sha, role };
}

export function localEngine() {
    const endpoint = docker(
        ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"],
        "Docker context",
    );
    requireCheck(
        endpoint.startsWith("unix:///") && !process.env.DOCKER_HOST && !process.env.DOCKER_CONTEXT,
        "требуется локальный Docker",
    );
    docker(["version", "--format", "{{.Server.Version}}"], "Docker Engine");
}

/** Имена создаются локально. При завершении удаляются только принадлежащие этому запуску ресурсы. */
export function sandbox(config, context) {
    const id = "velsa-rehearsal-" + randomUUID();
    const volumes = new Map();
    const tags = [];
    const recipe = join(context, "Dockerfile");
    const script = (name) => readFileSync(join(context, "scripts/release", name), "utf8");

    function build(sha, folder) {
        const pair = { sha };
        for (const role of ["runner", "migration"]) {
            const tag = id + ":" + role + "-" + sha;
            docker(
                [
                    "build",
                    "--load",
                    "--quiet",
                    "--target",
                    role,
                    "--file",
                    recipe,
                    "--build-arg",
                    "NEXT_PUBLIC_SITE_URL=" + config.origin,
                    "--label",
                    "org.opencontainers.image.revision=" + sha,
                    "--label",
                    "dev.velsa.role=" + role,
                    "--tag",
                    tag,
                    folder,
                ],
                "сборка " + role,
            );
            tags.push(tag);
            pair[role] = inspect(tag).id;
        }
        verifyPair(pair, sha, inspect);
        return pair;
    }

    function mount(key, target, readOnly = false) {
        if (!volumes.has(key)) {
            const name = id + "-" + key;
            docker(["volume", "create", "--label", "dev.velsa.run=" + id, name], "создание тома");
            const label = docker(
                ["volume", "inspect", "--format", '{{index .Labels "dev.velsa.run"}}', name],
                "проверка тома",
            );
            requireCheck(label === id, "принадлежность тома");
            volumes.set(key, name);
        }
        return [
            "--mount",
            "type=volume,source=" +
                volumes.get(key) +
                ",target=" +
                target +
                (readOnly ? ",readonly" : ""),
        ];
    }

    function driver(previous, candidate) {
        verifyPair(previous, config.parent, inspect);
        verifyPair(candidate, config.head, inspect);
        const pairs = { previous, candidate };
        const base = (volume) => [
            "run",
            "--rm",
            "--network",
            "none",
            "--pull",
            "never",
            "--env",
            "DATABASE_URL=" + config.database,
            ...mount(volume, "/data"),
        ];
        return {
            migrate(version, volume) {
                docker([...base(volume), pairs[version].migration], "migrate deploy: " + version);
            },
            db(action, volume) {
                const args = base(volume);
                if (action === "backup" || action === "restore") {
                    args.push(...mount("backup", "/snapshot", action === "restore"));
                }
                const helper =
                    script("database.mjs") +
                    '\nconsole.log(await control(process.argv[2], "/data/velsa.sqlite", "/snapshot/backup.sqlite", process.argv[3], process.argv[4]));';
                const pair = ["prepare", "backup", "restore"].includes(action)
                    ? previous
                    : candidate;
                return docker(
                    [
                        ...args,
                        "-i",
                        pair.migration,
                        "node",
                        "--input-type=module",
                        "-",
                        action,
                        BEFORE,
                        AFTER,
                    ],
                    "SQLite: " + action,
                    helper,
                );
            },
            read(version, volume) {
                const container = docker(
                    [
                        ...base(volume),
                        "--detach",
                        "--env",
                        "HOSTNAME=127.0.0.1",
                        pairs[version].runner,
                    ],
                    "запуск " + version,
                );
                try {
                    const result = docker(
                        ["exec", "-i", container, "node", "--input-type=module", "-"],
                        "проверка HTTP: " + version,
                        script("probe.mjs"),
                    );
                    return verifyHttp(JSON.parse(result), config.origin);
                } finally {
                    docker(["stop", "--time", "5", container], "остановка стенда");
                }
            },
        };
    }

    function cleanup() {
        let clean = true;
        for (const name of volumes.values()) {
            try {
                docker(["volume", "rm", name], "очистка тома");
            } catch {
                clean = false;
            }
        }
        for (const tag of tags) {
            try {
                docker(["image", "rm", tag], "очистка тега");
            } catch {
                clean = false;
            }
        }
        requireCheck(clean, "очистка стенда");
    }

    return { build, driver, cleanup };
}
