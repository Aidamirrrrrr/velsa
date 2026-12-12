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

const RAW_HEADER = /^:(100644|000000) (100644|000000) ([a-f0-9]{40}) ([a-f0-9]{40}) (A|D|M|R100)$/;
const ZERO_SHA = "0".repeat(40);
const ARCHIVE_ENTRY =
    /^openspec\/changes\/archive\/(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\/(\.openspec\.yaml|screenshots\/[a-z0-9][a-z0-9_-]*\.png)$/;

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
 * Проверяет обе стороны архивирования, включая календарную дату и точное имя файла.
 * @param {string} before
 * @param {string} after
 */
function archiveEntry(before, after) {
    const match = ARCHIVE_ENTRY.exec(after);
    if (!match) return null;
    const [, date, change, file] = match;
    const day = new Date(date);
    if (
        change === "archive" ||
        before !== `openspec/changes/${change}/${file}` ||
        !Number.isFinite(day.getTime()) ||
        day.toISOString().slice(0, 10) !== date
    ) {
        return null;
    }

    return { key: `${date}-${change}`, marker: file === ".openspec.yaml" };
}

/**
 * Разбирает Git --raw -z с точным поиском переименований. Неизвестный формат,
 * режим или недостающие данные всегда требуют полной проверки.
 * @param {string} eventName
 * @param {string} diff
 */
export function shouldRunFullCI(eventName, diff) {
    if (eventName !== "pull_request" || !diff || !diff.endsWith("\0")) return true;

    const fields = diff.slice(0, -1).split("\0");
    const markers = new Set();
    const screenshots = new Set();
    let index = 0;
    while (index < fields.length) {
        const match = RAW_HEADER.exec(fields[index++]);
        if (!match) return true;
        const [, oldMode, newMode, oldSha, newSha, status] = match;
        const before = fields[index++];
        const after = status === "R100" ? fields[index++] : before;
        if (
            !before ||
            !after ||
            (status === "M" && oldSha === newSha) ||
            (oldMode === "000000") !== (status === "A") ||
            (newMode === "000000") !== (status === "D") ||
            (oldSha === ZERO_SHA) !== (status === "A") ||
            (newSha === ZERO_SHA) !== (status === "D")
        ) {
            return true;
        }

        if (status === "R100") {
            if (oldSha !== newSha || before === after) return true;
            const archived = archiveEntry(before, after);
            if (archived) {
                (archived.marker ? markers : screenshots).add(archived.key);
                continue;
            }
        }
        if (!isDocumentationOnlyChange([before, after])) return true;
    }

    // Перенос одного изображения без соответствующей .openspec.yaml недостаточен.
    return [...screenshots].some((key) => !markers.has(key));
}

function getDiff() {
    const baseSha = process.env.GITHUB_BASE_SHA;
    const headSha = process.env.GITHUB_HEAD_SHA;

    if (!/^[a-f0-9]{40}$/i.test(baseSha ?? "") || !/^[a-f0-9]{40}$/i.test(headSha ?? "")) {
        throw new Error(
            "Для сравнения pull request требуются полные SHA базовой и головной веток.",
        );
    }

    const diff = execFileSync("git", [
        "diff",
        "--raw",
        "--no-abbrev",
        "-M100%",
        "-z",
        `${baseSha}...${headSha}`,
    ]);
    return new TextDecoder("utf-8", { fatal: true }).decode(diff);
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
        const diff = eventName === "pull_request" ? getDiff() : "";
        runFullCI = shouldRunFullCI(eventName ?? "", diff);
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
