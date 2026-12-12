import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkArchive, checksum, configuration, rehearse, RehearsalError } from "./checks.mjs";
import { command, localEngine, sandbox, source } from "./docker.mjs";

async function run() {
    const sha = (ref) =>
        command("git", ["rev-parse", "--verify", ref], "история Git: нужен первый родитель");
    const config = configuration(process.env, sha("HEAD"), sha("HEAD^1"));
    command(
        "git",
        ["diff", "--quiet", "HEAD", "--", "scripts/release", "Dockerfile"],
        "изменён код репетиции",
    );
    command(
        "git",
        ["ls-files", "--error-unmatch", "scripts/release/rehearse.mjs"],
        "репетиция отсутствует в Git",
    );
    localEngine();
    const scratch = mkdtempSync(join(tmpdir(), "velsa-source-"));
    const output = mkdtempSync(join(tmpdir(), "velsa-release-"));
    let success = false;
    try {
        const current = source(config.head, scratch);
        const parent = source(config.parent, scratch);
        const docker = sandbox(config, current);
        const manifest = join(output, "manifest.json");
        let report;
        try {
            console.error("Сборка предыдущей версии и кандидата из Git.");
            const previous = docker.build(config.parent, parent);
            const candidate = docker.build(config.head, current);
            const tar = join(output, "images.tar");
            command(
                "docker",
                ["image", "save", "-o", tar, candidate.runner, candidate.migration],
                "сохранение образов",
            );
            const sha256 = await checksum(tar);
            await checkArchive(tar, sha256);
            command("docker", ["image", "load", "-i", tar], "загрузка сохранённой пары");
            console.error("Проверка миграций, HTTP, копии SQLite и отката.");
            const checks = await rehearse(docker.driver(previous, candidate));
            report = { version: 1, recipe: config.head, previous, candidate, sha256, checks };
        } finally {
            docker.cleanup();
        }
        writeFileSync(manifest, JSON.stringify(report, null, 2) + "\n", {
            flag: "wx",
            mode: 0o600,
        });
        success = true;
        console.log(manifest);
    } finally {
        rmSync(scratch, { recursive: true, force: true });
        if (!success) rmSync(output, { recursive: true, force: true });
    }
}

run().catch((error) => {
    const stage = error instanceof RehearsalError ? error.message : "непредвиденная ошибка";
    console.error("Репетиция не пройдена: " + stage);
    process.exitCode = 1;
});
