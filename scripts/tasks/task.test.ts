// @vitest-environment node
import { execFileSync } from "node:child_process";
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runTask } from "./task.mjs";

const login = "Aidamirrrrrr";
const nameWithOwner = login + "/velsa";
const url = "https://github.com/" + nameWithOwner;
const time = "2026-12-11T00:00:00Z";
const page = <T>(...nodes: T[]) => ({ nodes, pageInfo: { hasNextPage: false } });
const pr = { number: 350, title: "Задача", headRefName: "fix/42-page", author: { login } };
const blocker = { number: 12, state: "OPEN", stateReason: "", repository: { nameWithOwner } };
function snapshot(oid: string) {
    return {
        viewer: { login },
        repository: {
            nameWithOwner,
            defaultBranchRef: { name: "main", target: { oid } },
            refs: page<{ name: string }>(),
            pullRequests: page<typeof pr>(),
            issue: {
                number: 42,
                state: "OPEN",
                updatedAt: time,
                url: url + "/issues/42",
                title: "Задача",
                body: "## Критерии приёмки\n\n- Проверить сценарий.\n\nЗависимости: нет\n\nРиск: высокий",
                assignees: page({ login }),
                projectItems: page({
                    project: { id: "PVT_kwHOCZVwFs4BvENA" },
                    fieldValueByName: { name: "Ready", updatedAt: time },
                }),
                comments: {
                    totalCount: 0,
                    nodes: [] as { url: string; updatedAt: string; author: { login: string } }[],
                },
                issueDependenciesSummary: { totalBlockedBy: 0 },
                linkedBranches: page<{
                    ref: { name: string; repository: { nameWithOwner: string } };
                }>(),
                blockedBy: page<typeof blocker>(),
                closedByPullRequestsReferences: page<typeof pr & { state: string }>(),
            },
        },
    };
}

const roots: string[] = [];
afterEach(() => {
    vi.unstubAllEnvs();
    for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture() {
    const dir = mkdtempSync(join(tmpdir(), "velsa doctor "));
    roots.push(dir);
    // Никогда не создавать тестовый коммит или refs в репозитории вызывающего процесса.
    for (const key of Object.keys(process.env))
        if (key.startsWith("GIT_")) vi.stubEnv(key, undefined);
    vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
    vi.stubEnv("GIT_CONFIG_GLOBAL", join(dir, "isolated.gitconfig"));
    const cwd = join(dir, "shop");
    mkdirSync(cwd);
    const git = (...args: string[]) =>
        execFileSync("git", args, {
            cwd,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "pipe"],
        }).trim();
    git("init", "--template=", "-b", "main");
    git("remote", "add", "origin", url + ".git");
    git(
        "-c",
        "user.name=Tester",
        "-c",
        "user.email=test@example.test",
        "-c",
        "commit.gpgsign=false",
        "commit",
        "--allow-empty",
        "-m",
        "fixture",
    );
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    const data = snapshot(git("rev-parse", "HEAD"));
    const request = vi.fn((): unknown => data);
    const call = (...args: string[]) => runTask(args, { cwd, request });
    const doctor = () => call("doctor", "42");
    const prepare = (key: string) =>
        call("prepare", "42", "fix", "catalog", "3242", "--confirm", key);
    return { dir, cwd, git, data, request, call, doctor, prepare, issue: data.repository.issue };
}

describe("Проверка задачи", () => {
    it("читает состояние без записи и создаёт одну рабочую копию только после повторной сверки", () => {
        const { git, dir, cwd, doctor, prepare, request } = fixture();
        const before = git("show-ref");
        writeFileSync(join(cwd, ".env"), "PRIVATE=local");
        const report = doctor();
        expect(report.reasons).toEqual([]);
        expect(report.confirmation).toMatch(/^[a-f0-9]{16}$/);
        expect(git("show-ref")).toBe(before);
        expect(readdirSync(dir)).toEqual(["shop"]);
        const result = prepare(report.confirmation);
        expect(request).toHaveBeenCalledTimes(2);
        expect(result.branch).toBe("fix/42-catalog");
        expect(result.e2e).toBe("npm run test:e2e:worktree -- 3242");
        expect(git("rev-parse", "fix/42-catalog")).toBe(git("rev-parse", "origin/main"));
        expect(git("worktree", "list", "--porcelain")).toContain(result.destination);
        expect(existsSync(join(result.destination, ".env"))).toBe(false);
        expect(doctor().worktrees).toContain(result.destination);
        expect(() => prepare(report.confirmation)).toThrow();
        expect(git("branch", "--show-current")).toBe("main");
    });

    it("не принимает пустой каталог, файл или ссылку, в том числе после согласования", () => {
        const { git, dir, doctor, prepare } = fixture();
        const report = doctor();
        mkdirSync(report.destination);
        expect(() => prepare(report.confirmation)).toThrow();
        expect(readdirSync(report.destination)).toEqual([]);
        rmSync(report.destination, { recursive: true });
        writeFileSync(report.destination, "сохранить");
        expect(() => prepare(report.confirmation)).toThrow();
        rmSync(report.destination);
        symlinkSync(dir, report.destination, "junction");
        expect(() => prepare(report.confirmation)).toThrow();
        expect(git("branch", "--list", "fix/42-*")).toBe("");
    });

    it("проверяет изменения комментариев и владельца между командами", () => {
        const { doctor, prepare, issue, git } = fixture();
        const { confirmation } = doctor();
        issue.title += "!";
        expect(() => prepare(confirmation)).toThrow();
        issue.title = "Задача";
        issue.comments = {
            totalCount: 1,
            nodes: [{ url: url + "/issues/42#issuecomment-1", updatedAt: time, author: { login } }],
        };
        expect(() => prepare(confirmation)).toThrow();
        const next = doctor().confirmation;
        issue.assignees = page({ login: "another" });
        expect(() => prepare(next)).toThrow();
        expect(git("branch", "--list", "fix/42-*")).toBe("");
    });

    it("учитывает связанную ветку без номера и создание другой ветки во время запроса", () => {
        const { doctor, prepare, data, issue, request, git, dir } = fixture();
        issue.linkedBranches = page({
            ref: { name: "feature/legacy", repository: { nameWithOwner } },
        });
        expect(doctor().branches).toEqual([nameWithOwner + ":feature/legacy"]);
        expect(doctor().confirmation).toBeUndefined();
        issue.linkedBranches = page();
        const { confirmation } = doctor();
        request.mockImplementationOnce(() => {
            git("branch", "fix/42-concurrent");
            return data;
        });
        expect(() => prepare(confirmation)).toThrow();
        expect(readdirSync(dir)).toEqual(["shop"]);
    });

    it("останавливается при неполном PR, неправильном origin и переопределённом пути Git", () => {
        const { data, git, request, doctor } = fixture();
        data.repository.pullRequests = page({ ...pr, headRefName: "" });
        expect(() => doctor()).toThrow(/PR/);
        git("remote", "set-url", "origin", "https://example.test/other.git");
        expect(() => doctor()).toThrow(/origin/);
        vi.stubEnv("GIT_WORK_TREE", "/bad");
        expect(() => doctor()).toThrow(/путей Git/);
        expect(request).toHaveBeenCalledTimes(1);
    });

    it("защищает назначение Андрея, его номера и связанные PR", () => {
        const { issue, call, doctor } = fixture();
        issue.assignees = page({ login: "avmiroshnikov88yandex" });
        expect(doctor().reasons.join()).toMatch(/Андре/);
        issue.assignees = page({ login });
        issue.closedByPullRequestsReferences = page({
            ...pr,
            headRefName: "other",
            number: 137,
            state: "OPEN",
        });
        expect(doctor().reasons.join()).toMatch(/Андре/);
        issue.closedByPullRequestsReferences = page();
        for (const number of [21, 24]) {
            issue.number = number;
            issue.url = url + "/issues/" + number;
            expect(call("doctor", String(number)).reasons.join()).toMatch(/Андре/);
        }
    });

    it("различает целые номера, открытые PR, локальные и удалённые ветки", () => {
        const { data, git, doctor } = fixture();
        git("branch", "test/420-neighbor");
        data.repository.refs = page({ name: "feat/142-neighbor" });
        expect(doctor().reasons).toEqual([]);
        git("branch", "test/42-local");
        data.repository.refs = page({ name: "feat/42-remote" });
        data.repository.pullRequests = page(pr);
        const result = doctor();
        expect(result.branches).toEqual(
            expect.arrayContaining(["test/42-local", "feat/42-remote"]),
        );
        expect(result.prs).toContain(350);
        expect(result.confirmation).toBeUndefined();
    });

    it("не разрешает подготовку при неполном, неоднозначном или устаревшем состоянии", () => {
        const { data, issue, doctor } = fixture();
        const initial = structuredClone(issue);
        for (const change of [
            { state: "CLOSED" },
            { assignees: page() },
            { assignees: page({ login }, { login: "other" }) },
            { projectItems: page() },
            { projectItems: page(...issue.projectItems.nodes, ...issue.projectItems.nodes) },
            { body: "Зависимости: нет\nРиск: низкий" },
            { body: initial.body.replace("Проверить сценарий.", "[ ]") },
            { body: initial.body.replace("Проверить сценарий.", "TODO") },
            { body: initial.body.replace("нет", "уточнить") },
            { body: initial.body.replace("высокий", "потом") },
        ]) {
            Object.assign(issue, initial, change);
            expect(doctor().confirmation).toBeUndefined();
        }
        Object.assign(issue, initial);
        issue.projectItems.nodes[0].fieldValueByName.name = "In progress";
        expect(doctor().confirmation).toBeUndefined();
        issue.projectItems.nodes[0].fieldValueByName.name = "Ready";
        data.repository.defaultBranchRef.target.oid = "f".repeat(40);
        expect(doctor().confirmation).toBeUndefined();
        data.repository.refs.pageInfo.hasNextPage = true;
        expect(() => doctor()).toThrow();
    });

    it("учитывает блокировки GitHub и явно перечисленные зависимости", () => {
        const { issue, request, doctor, data } = fixture();
        issue.issueDependenciesSummary.totalBlockedBy = 1;
        issue.blockedBy = page(blocker);
        expect(doctor().reasons.join()).toContain("#12");
        issue.blockedBy.nodes[0] = { ...blocker, state: "CLOSED", stateReason: "COMPLETED" };
        issue.body = issue.body.replace("нет", "#12");
        expect(doctor().reasons).toEqual([]);
        issue.body = issue.body.replace("#12", "#12, #14");
        request
            .mockImplementationOnce(() => data)
            .mockReturnValueOnce({
                repository: { i14: { ...blocker, number: 14 } },
            });
        expect(doctor().reasons.join()).toContain("#14");
    });

    it("отклоняет произвольные аргументы до запуска gh", () => {
        const { call, request } = fixture();
        for (const args of [
            ["doctor", "1;echo"],
            ["doctor", "-1"],
            ["doctor", "001"],
            ["doctor", "42", "extra"],
            ["prepare", "42", "fix", "../escape", "3142", "--confirm", "0".repeat(16)],
            ["prepare", "42", "other", "name", "3142", "--confirm", "0".repeat(16)],
            ["prepare", "42", "fix", "name", "3000 && echo", "--confirm", "0".repeat(16)],
            ["prepare", "42", "fix", "name", "3142"],
        ])
            expect(() => call(...args)).toThrow();
        expect(request).not.toHaveBeenCalled();
    });
});
