import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BEFORE, configuration, RehearsalError, requireCheck } from "../release/checks.mjs";
import { command, localEngine, sandbox, source } from "../release/docker.mjs";
import { issueCertificates } from "./certificates.mjs";
import { checkContainer, exercise } from "./checks.mjs";

const docker = (args, step, input) => command("docker", args, step, input);

function logs(id) {
    // Docker разделяет stdout и stderr. Проверяем оба потока без вывода наружу.
    const result = spawnSync("docker", ["logs", id], {
        encoding: "utf8",
        timeout: 10000,
        env: { PATH: process.env.PATH, HOME: process.env.HOME },
    });
    requireCheck(result.status === 0, "чтение журнала Nginx");
    return [result.stdout, result.stderr].filter(Boolean).join("\n");
}

function runStack(pair, context, folder) {
    const name = "velsa-edge-" + randomUUID();
    const file = join(folder, "compose.yaml");
    for (const entry of ["compose.yaml", "nginx.conf", "observer.mjs"]) {
        copyFileSync(join(context, "scripts/edge", entry), join(folder, entry));
    }
    const compose = (args, step, input) =>
        docker(
            ["compose", "--env-file", "/dev/null", "--project-name", name, "-f", file, ...args],
            step,
            input,
        );
    const tags = [];
    try {
        for (const role of ["runner", "migration"]) {
            const tag = name + ":" + role;
            docker(["image", "tag", pair[role], tag], "локальный образ " + role);
            tags.push(tag);
        }
        compose(["create", "--no-build"], "создание контейнеров");
        const ids = {};
        for (const service of ["migration", "app", "proxy", "observer", "probe"]) {
            const id = compose(["ps", "-aq", service], "контейнер " + service);
            requireCheck(/^[0-9a-f]{12,64}$/.test(id), "ID контейнера " + service);
            ids[service] = id;
            const template =
                "{{.Image}} {{len .HostConfig.PortBindings}} {{.HostConfig.Privileged}}";
            const [image, ports, privileged] = docker(
                ["inspect", "--format", template, id],
                "изоляция " + service,
            ).split(" ");
            const expected =
                service === "proxy"
                    ? docker(
                          [
                              "image",
                              "inspect",
                              "--format",
                              "{{.Id}}",
                              compose(["config", "--images", "proxy"], "образ Nginx"),
                          ],
                          "ID Nginx",
                      )
                    : service === "migration"
                      ? pair.migration
                      : pair.runner;
            checkContainer(
                { image, published: ports !== "0", privileged: privileged !== "false" },
                expected,
            );
        }
        console.log("Применяю миграции и добавляю контрольный товар.");
        docker(["start", "-a", ids.migration], "миграции SQLite");
        requireCheck(
            docker(["wait", ids.migration], "проверка миграций") === "0",
            "миграции SQLite",
        );
        const fixture =
            readFileSync(join(context, "scripts/release/database.mjs"), "utf8") +
            '\nawait control("prepare","/data/velsa.sqlite",null,"' +
            BEFORE +
            '");';
        compose(
            ["run", "--rm", "--no-deps", "-T", "migration", "node", "--input-type=module", "-"],
            "контрольный товар",
            fixture,
        );
        docker(["start", ids.app, ids.observer, ids.probe], "приложение и наблюдатель");
        docker(["start", ids.proxy], "запуск Nginx");
        docker(["exec", ids.proxy, "nginx", "-t"], "конфигурация Nginx");
        const test =
            readFileSync(join(context, "scripts/edge/probe.mjs"), "utf8") +
            '\nimport {readFileSync} from "node:fs"; await check(process.argv[2],client(readFileSync("/ca.crt")));';
        exercise({
            probe(phase) {
                console.log("Проверка HTTPS: " + phase);
                docker(
                    ["exec", "-i", ids.probe, "node", "--input-type=module", "-", phase],
                    "проверка HTTPS: " + phase,
                    test,
                );
            },
            stop: () => docker(["stop", "--time", "5", ids.app], "остановка приложения"),
            start: () => docker(["start", ids.app], "возврат приложения"),
            logs: () => logs(ids.proxy),
        });
    } finally {
        try {
            compose(["down", "--volumes", "--timeout", "5"], "очистка проекта " + name);
        } finally {
            if (tags.length) docker(["image", "rm", ...tags], "очистка тегов " + name);
        }
    }
}

function run() {
    const sha = (ref) => command("git", ["rev-parse", "--verify", ref], "история Git");
    const config = configuration(
        {
            RELEASE_SHA: process.env.RELEASE_SHA,
            DATABASE_URL: "file:/data/velsa.sqlite",
            NEXT_PUBLIC_SITE_URL: "https://velsa.test",
        },
        sha("HEAD"),
        sha("HEAD^1"),
    );
    command(
        "git",
        [
            "diff",
            "--quiet",
            "HEAD",
            "--",
            "scripts/edge",
            "scripts/release",
            "Dockerfile",
            ".dockerignore",
        ],
        "изменены файлы стенда",
    );
    command(
        "git",
        ["ls-files", "--error-unmatch", "scripts/edge/rehearse.mjs"],
        "стенд отсутствует в Git",
    );
    localEngine();
    const folder = mkdtempSync(join(tmpdir(), "velsa-edge-"));
    try {
        const context = source(config.head, folder);
        const builder = sandbox(config, context);
        try {
            console.log("Собираю пару образов " + config.head);
            const pair = builder.build(config.head, context);
            issueCertificates(folder);
            runStack(pair, context, folder);
        } finally {
            builder.cleanup();
        }
    } finally {
        rmSync(folder, { recursive: true, force: true });
    }
    console.log("HTTPS, заголовки, журнал и восстановление SQLite после перезапуска проверены.");
}

try {
    run();
} catch (error) {
    const stage = error instanceof RehearsalError ? error.message : "непредвиденная ошибка";
    console.error("Стенд не прошёл проверку: " + stage);
    process.exitCode = 1;
}
