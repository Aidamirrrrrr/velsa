import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { parse } from "yaml";

const EXACT = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;

export function assertExactVersions(manifest) {
    function check(entries, path) {
        for (const [name, version] of Object.entries(entries)) {
            const key = `${path}.${name}`;
            if (version && typeof version === "object" && path.startsWith("overrides")) {
                check(version, key);
            } else if (typeof version !== "string" || !EXACT.test(version)) {
                throw new Error(`${key}: требуется точная стабильная версия вместо ${version}`);
            }
        }
    }

    for (const field of ["dependencies", "devDependencies", "optionalDependencies", "overrides"]) {
        check(manifest[field] ?? {}, field);
    }
}

/** GitHub Advisory Database принимает owner/repo@версия, без v и пути подкаталога. */
export function workflowActions(source) {
    const actions = [];
    for (const job of Object.values(parse(source).jobs)) {
        for (const { uses } of [job, ...(job.steps ?? [])]) {
            if (!uses || uses.startsWith("./")) continue;
            const [, repo, version] = /^([\w.-]+\/[\w.-]+)(?:\/[^@]+)?@v?(.+)$/.exec(uses) ?? [];
            if (!version || !EXACT.test(version)) {
                throw new Error(`Укажите точную версию действия: ${uses}`);
            }
            actions.push(`${repo}@${version}`);
        }
    }
    return actions;
}

export function assertSafeAdvisories(advisories) {
    if (!Array.isArray(advisories)) throw new Error("Не получен список бюллетеней");
    const blocking = [];
    for (const entry of advisories) {
        const { severity, cvss, cvss_severities: scores } = entry;
        if (!["info", "low", "moderate", "medium", "high", "critical"].includes(severity)) {
            throw new Error("Неизвестный уровень уязвимости");
        }
        const id = entry.html_url ?? entry.url ?? entry.ghsa_id ?? entry.name;
        const highScore = [cvss, ...Object.values(scores ?? {})].some((item) => item?.score >= 7);
        if (highScore || severity === "high" || severity === "critical") {
            blocking.push(`${id} (${severity})`);
        } else {
            console.warn(`${id} (${severity})`);
        }
    }
    if (blocking.length) throw new Error(`Опасные зависимости: ${blocking.join(", ")}`);
}

export function checkNpmReport(report) {
    if (
        report.auditReportVersion !== 2 ||
        !report.vulnerabilities ||
        typeof report.vulnerabilities !== "object" ||
        Array.isArray(report.vulnerabilities) ||
        report.error
    ) {
        throw new Error("Не получен корректный отчёт npm audit");
    }
    const findings = Object.values(report.vulnerabilities);
    assertSafeAdvisories(
        findings.flatMap((item) => [item, ...item.via.filter((via) => typeof via !== "string")]),
    );
}

function auditNpm() {
    const result = spawnSync(
        process.execPath,
        [
            process.env.npm_execpath,
            "audit",
            "--package-lock-only",
            "--include=dev",
            "--audit-level=high",
            "--json",
        ],
        { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    );
    if (result.error) throw result.error;
    if (result.stderr) process.stderr.write(result.stderr);
    checkNpmReport(JSON.parse(result.stdout));
    if (result.status !== 0) throw new Error(`npm audit завершился с кодом ${result.status}`);
}

async function auditActions() {
    const dir = ".github/workflows";
    const actions = readdirSync(dir)
        .filter((name) => /\.ya?ml$/.test(name))
        .flatMap((name) => workflowActions(readFileSync(`${dir}/${name}`, "utf8")));
    const versions = [...new Set(actions)];
    if (!versions.length) throw new Error("Не найдены версии GitHub Actions");
    console.log("GitHub Actions:", versions.join(", "));

    const url = new URL("https://api.github.com/advisories");
    url.searchParams.set("ecosystem", "actions");
    url.searchParams.set("affects", versions.join(","));
    url.searchParams.set("is_withdrawn", "false");
    url.searchParams.set("per_page", "100");
    for (let page = 1; ; page++) {
        url.searchParams.set("page", String(page));
        const response = await fetch(url, {
            headers: process.env.GH_TOKEN
                ? { Authorization: `Bearer ${process.env.GH_TOKEN}` }
                : {},
            signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) throw new Error(`GitHub Advisory Database: HTTP ${response.status}`);
        const entries = await response.json();
        assertSafeAdvisories(entries);
        if (entries.length < 100) break;
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    assertExactVersions(JSON.parse(readFileSync("package.json", "utf8")));
    auditNpm();
    await auditActions();
    console.log("Блокирующих бюллетеней не найдено.");
}
