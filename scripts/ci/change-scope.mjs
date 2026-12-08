import { appendFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const DOCUMENTATION_PATHS = [
    /^README\.md$/,
    /^AGENTS\.md$/,
    /^CONTRIBUTING\.md$/,
    /^docs\/.+\.mdx?$/,
    /^\.agents\/.+\.md$/,
    /^\.github\/ISSUE_TEMPLATE\/.+\.md$/,
    /^\.github\/PULL_REQUEST_TEMPLATE\.md$/,
    /^openspec\/(?:specs|changes)\/.+\.md$/,
    /^openspec\/changes\/.+\/\.openspec\.ya?ml$/,
];

/**
 * Возвращает true, если непустой набор путей целиком входит в документационный allowlist.
 * @param {readonly string[]} paths
 */
export function isDocumentationOnlyChange(paths) {
    return (
        paths.length > 0 &&
        paths.every((path) => DOCUMENTATION_PATHS.some((pattern) => pattern.test(path)))
    );
}

/**
 * Решает, нужен ли полный CI. Любое событие, кроме PR, проверяется полностью.
 * @param {string} eventName
 * @param {readonly string[]} paths
 */
export function shouldRunFullCI(eventName, paths) {
    return eventName !== "pull_request" || !isDocumentationOnlyChange(paths);
}

function getChangedPaths() {
    const baseSha = process.env.GITHUB_BASE_SHA;
    const headSha = process.env.GITHUB_HEAD_SHA;

    if (!/^[a-f0-9]{40}$/i.test(baseSha ?? "") || !/^[a-f0-9]{40}$/i.test(headSha ?? "")) {
        throw new Error(
            "Для сравнения pull request требуются полные SHA базовой и головной веток.",
        );
    }

    const diff = execFileSync("git", ["diff", "--name-only", "-z", `${baseSha}...${headSha}`], {
        encoding: "utf8",
    });

    return diff.split("\0").filter(Boolean);
}

function writeResult(runFullCI) {
    const output = `run_full_ci=${runFullCI}\n`;
    const outputFile = process.env.GITHUB_OUTPUT;

    if (outputFile) {
        appendFileSync(outputFile, output);
        return;
    }

    writeFileSync(1, output);
}

function main() {
    let runFullCI = true;

    try {
        const eventName = process.env.GITHUB_EVENT_NAME;
        const paths = eventName === "pull_request" ? getChangedPaths() : [];
        runFullCI = shouldRunFullCI(eventName ?? "", paths);
    } catch (error) {
        console.error(
            "Не удалось безопасно определить scope изменений; запускается полный CI.",
            error,
        );
    }

    writeResult(runFullCI);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    main();
}
