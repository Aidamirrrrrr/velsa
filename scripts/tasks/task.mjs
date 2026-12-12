import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectGitHub, readGitHub } from "./github.mjs";

const andrey = "avmiroshnikov88yandex";

function parse(args) {
    const [mode, id, type, slug, port, flag, key] = args;
    if (!/^[1-9]\d{0,8}$/.test(id ?? "")) throw new Error("Укажите положительный номер задачи.");
    if (mode === "doctor" && args.length === 2) return { number: Number(id) };
    if (
        mode !== "prepare" ||
        args.length !== 7 ||
        !/^(feat|fix|refactor|chore|docs|test|perf)$/.test(type) ||
        !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug) ||
        slug.length > 52 ||
        !/^[1-9]\d{3,4}$/.test(port) ||
        Number(port) < 1024 ||
        Number(port) > 65535 ||
        flag !== "--confirm" ||
        !/^[a-f0-9]{16}$/.test(key)
    )
        throw new Error(
            "Формат: doctor <номер> или prepare <номер> <тип> <slug> <порт> --confirm <отпечаток>.",
        );
    return { number: Number(id), branch: `${type}/${id}-${slug}`, port, key };
}

function git(cwd, ...args) {
    try {
        return execFileSync("git", args, {
            cwd,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "pipe"],
            env: {
                ...process.env,
                GIT_OPTIONAL_LOCKS: "0",
                GIT_NO_LAZY_FETCH: "1",
                GIT_TERMINAL_PROMPT: "0",
            },
        });
    } catch {
        throw new Error(`Ошибка git ${args[0]}. Проверьте рабочие копии и ветки вручную.`);
    }
}

function verifyOrigin(cwd) {
    if (
        [
            "GIT_DIR",
            "GIT_WORK_TREE",
            "GIT_INDEX_FILE",
            "GIT_COMMON_DIR",
            "GIT_OBJECT_DIRECTORY",
        ].some((key) => process.env[key] !== undefined)
    )
        throw new Error("Запускайте команду в рабочей копии без переопределения путей Git.");
    const origin = git(cwd, "remote", "get-url", "origin").trim();
    if (
        !/^(?:git@github\.com:|https:\/\/github\.com\/|ssh:\/\/git@github\.com\/)Aidamirrrrrr\/velsa(?:\.git)?$/i.test(
            origin,
        )
    )
        throw new Error("Ожидается origin Aidamirrrrrr/velsa на github.com.");
}

function inspectLocal(cwd) {
    const entries = git(cwd, "worktree", "list", "--porcelain", "-z").split("\0\0").filter(Boolean);
    const trees = entries.map((entry) => {
        const [first, ...rest] = entry.split("\0");
        if (!first.startsWith("worktree ") || rest.includes("bare"))
            throw new Error("Неизвестный формат worktree.");
        return {
            path: first.slice(9),
            branch: rest.find((line) => line.startsWith("branch refs/heads/"))?.slice(18),
        };
    });
    if (!trees.length) throw new Error("Основная рабочая копия не найдена.");
    const refs = git(cwd, "for-each-ref", "--format=%(refname:strip=2)", "refs/heads")
        .trim()
        .split("\n");
    const originMain = git(
        cwd,
        "rev-parse",
        "--verify",
        "refs/remotes/origin/main^{commit}",
    ).trim();
    return { refs, trees, originMain, parent: dirname(realpathSync(trees[0].path)) };
}

function review(remote, local) {
    const { open, linked, linkedBranches, remote: heads, ...issue } = remote;
    const { number, main, assignees, viewer } = issue;
    const matches = (value) => new RegExp(`(?:^|[/_-])${number}(?:$|[/_.-])`).test(value);
    const branches = [
        ...new Set([...linkedBranches, ...[...local.refs, ...heads].filter(matches)]),
    ];
    const worktrees = local.trees
        .filter((tree) => matches(tree.branch) || matches(basename(tree.path)))
        .map((tree) => tree.path);
    const pulls = [
        ...linked,
        ...open.filter(
            (pr) => matches(pr.headRefName) || new RegExp(`#${number}(?![0-9])`).test(pr.title),
        ),
    ];
    const prs = [...new Set(pulls.map((pr) => pr.number))];
    const destination = join(local.parent, `velsa-task-${number}`);
    const reasons = [];
    if (
        [21, 24].includes(number) ||
        assignees.some((login) => login.toLowerCase() === andrey) ||
        pulls.some(
            (pr) => [137, 166].includes(pr.number) || pr.author?.login?.toLowerCase() === andrey,
        )
    )
        reasons.push("Задача или PR Андрея: не трогать.");
    if (issue.state !== "OPEN" || issue.status !== "Ready" || !issue.statusUpdatedAt)
        reasons.push("Нужна открытая задача в Ready.");
    if (assignees.length !== 1 || assignees[0] !== viewer)
        reasons.push("Нужно одно согласованное назначение на текущий аккаунт.");
    if (!issue.criteria) reasons.push("Неизвестны критерии приёмки.");
    if (!issue.risk) reasons.push("Неизвестен риск. Нужна ручная проверка и полный набор тестов.");
    if (!issue.declared) reasons.push("Список зависимостей не подтверждён.");
    for (const dep of issue.dependencies)
        if (!dep.completed)
            reasons.push(`Не завершена зависимость ${dep.repository}#${dep.number}.`);
    if (prs.length || branches.length || worktrees.length)
        reasons.push("Уже есть PR, ветка или worktree.");
    if (main !== local.originMain)
        reasons.push("Устарел origin/main. Выполните git fetch origin main и повторите проверку.");
    if (lstatSync(destination, { throwIfNoEntry: false })) reasons.push("Целевой путь занят.");
    const report = { ...issue, branches, worktrees, prs, destination, reasons };
    const confirmation = reasons.length
        ? undefined
        : createHash("sha256").update(JSON.stringify(report)).digest("hex").slice(0, 16);
    return { ...report, confirmation };
}

/** Сначала сверяет состояние заново; ни одна ветка этой функции не изменяет GitHub. */
export function runTask(args, { cwd = process.cwd(), request = readGitHub } = {}) {
    const plan = parse(args);
    verifyOrigin(cwd);
    const remote = inspectGitHub(plan.number, request);
    // Учитываем и ветки, созданные другим исполнителем во время запроса к GitHub.
    if (plan.branch) verifyOrigin(cwd);
    const report = review(remote, inspectLocal(cwd));
    if (!plan.branch) return report;
    if (!report.confirmation || plan.key !== report.confirmation)
        throw new Error("Снимок изменился или задача занята. Повторите doctor.");
    // Только новый каталог. Не захватываем существующие пути и не удаляем их при ошибке.
    mkdirSync(report.destination, { mode: 0o700 });
    git(
        cwd,
        "worktree",
        "add",
        "--no-track",
        "-b",
        plan.branch,
        "--",
        report.destination,
        report.main,
    );
    return { ...report, branch: plan.branch, e2e: `npm run test:e2e:worktree -- ${plan.port}` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try {
        const report = runTask(process.argv.slice(2));
        const next = report.reasons.length
            ? "Не начинайте работу. Сверьте причины остановки с владельцем."
            : report.branch
              ? "Сверьте назначение и вручную обновите статус."
              : "Сверьте комментарии, владельца и файлы. Снимок не резервирует задачу.";
        console.log(JSON.stringify({ ...report, next }, null, 2));
        if (report.reasons.length) process.exitCode = 1;
    } catch (error) {
        console.error("СТОП:", error.message);
        process.exitCode = 2;
    }
}
