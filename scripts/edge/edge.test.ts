// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { issueCertificates } from "./certificates.mjs";
import { checkContainer, checkLogs, exercise } from "./checks.mjs";
import { boundary, client, unavailable, verifySite } from "./probe.mjs";

const read = (file: string) => readFileSync("scripts/edge/" + file, "utf8");
const profile = parse(read("compose.yaml"));
const logs = ["308", "421", "200", "502", "200"]
    .map((code) => "status=" + code + " duration=0.003")
    .join("\n");

describe("изоляция профиля", () => {
    it("разделяет клиента и приложение, не публикует порты или чужие тома", () => {
        const { services, networks, volumes } = profile;
        expect(networks).toEqual({ frontend: { internal: true }, backend: { internal: true } });
        expect(services.app.networks).toEqual(["backend"]);
        expect(services.probe.networks).toEqual(["frontend"]);
        expect(services.proxy.networks.frontend.aliases).toEqual(["velsa.test"]);
        expect(services.migration.network_mode).toBe("none");
        expect(volumes).toEqual({ data: {} });
        for (const service of Object.values(services)) {
            expect(service).not.toHaveProperty("ports");
            expect(service).not.toHaveProperty("env_file");
            expect(service).not.toHaveProperty("build");
        }
        expect(services.proxy.image).toMatch(/^nginx@sha256:[a-f0-9]{64}$/);
        expect(services.probe.volumes).toEqual(["./ca.crt:/ca.crt:ro"]);
        expect(read("compose.yaml")).not.toContain("ca.key");
    });
    it.each([
        { image: "other", published: false, privileged: false },
        { image: "expected", published: true, privileged: false },
        { image: "expected", published: false, privileged: true },
    ])("останавливается при неверном ID или параметрах запуска", (state) => {
        expect(() => checkContainer(state, "expected")).toThrow();
    });
    it("не передаёт прокси недоверенные заголовки и не выводит адреса в журнал", () => {
        const config = read("nginx.conf");
        expect(config).toContain("proxy_set_header X-Forwarded-For $remote_addr;");
        expect(config).not.toContain("$proxy_add_x_forwarded_for");
        expect(config).toContain('proxy_set_header Forwarded "";');
        expect(config).toContain("error_log /dev/stderr crit;");
        expect(config).toContain("log_format minimal 'status=$status duration=$request_time';");
    });
});

describe("доверие к одноразовому CA", () => {
    it("проверяет живой TLS-сеанс, неверное имя и отсутствие доверия", async () => {
        const dir = mkdtempSync(join(tmpdir(), "velsa-edge-test-"));
        const load = (name: string) => readFileSync(join(dir, name));
        try {
            issueCertificates(dir);
            expect(statSync(dir).mode & 0o077).toBe(0);
            const server = createServer(
                { key: load("server.key"), cert: load("server.crt") },
                (_, response) => response.end("ok"),
            );
            await new Promise<void>((done, fail) =>
                server.once("error", fail).listen(0, "127.0.0.1", done),
            );
            try {
                const addr = server.address();
                if (!addr || typeof addr === "string") throw new Error("Нет порта");
                const send = client(load("ca.crt"), "127.0.0.1", 0, addr.port);
                await expect(send("/")).resolves.toMatchObject({ status: 200, data: "ok" });
                await expect(send("/", { trusted: false })).rejects.toMatchObject({
                    code: expect.stringMatching(/UNABLE_TO_|SELF_SIGNED/),
                });
                await expect(send("/", { name: "other.test" })).rejects.toMatchObject({
                    code: "ERR_TLS_CERT_ALTNAME_INVALID",
                });
            } finally {
                server.close();
            }
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    }, 15000);
    it("не принимает редирект на переданный клиентом адрес", async () => {
        await expect(
            boundary(async () => ({ status: 308, headers: { location: "https://other.test/" } })),
        ).rejects.toThrow();
    });
});

describe("готовность и восстановление", () => {
    const valid = {
        "/": { status: 200, headers: { "x-content-type-options": "nosniff" } },
        "/login": {
            status: 200,
            headers: { "x-robots-tag": "noindex", "cache-control": "private, no-store" },
        },
        "/robots.txt": { status: 200, data: "Sitemap: https://velsa.test/sitemap.xml" },
        "/api/search-suggestions?q=VelsaReleaseProbeBefore": {
            status: 200,
            data: JSON.stringify({
                suggestions: [{ id: "release-probe", name: "VelsaReleaseProbeBefore" }],
            }),
        },
    };
    it("проверяет не только код главной, но и приватность, origin и результат поиска", async () => {
        await verifySite(async (path: keyof typeof valid) => valid[path]);
        for (const path of Object.keys(valid)) {
            await expect(
                verifySite(async (key: keyof typeof valid) =>
                    key === path
                        ? { status: 200, headers: {}, data: '{"suggestions":[]}' }
                        : valid[key],
                ),
            ).rejects.toThrow();
        }
    });
    it("не подменяет отказ прокси ошибкой приложения или успешным ответом из кэша", async () => {
        await unavailable(async () => ({ status: 502 }));
        for (const status of [200, 404, 500]) {
            await expect(unavailable(async () => ({ status }))).rejects.toThrow();
        }
    });
    it("подтверждает отказ и восстановление в заданном порядке", () => {
        const calls: string[] = [];
        const driver = {
            probe: (phase: string) => calls.push(phase),
            stop: () => calls.push("stop"),
            start: () => calls.push("start"),
            logs: () => logs,
        };
        exercise(driver);
        expect(calls).toEqual(["ready", "stop", "outage", "start", "recovered"]);
        const report = vi.fn();
        expect(() =>
            exercise({
                ...driver,
                logs: report,
                probe: (phase: string) => {
                    if (phase === "recovered") throw new Error("Не готово");
                },
            }),
        ).toThrow("Не готово");
        expect(report).not.toHaveBeenCalled();
    });
    it.each([
        "",
        logs.split("\n")[2],
        logs + "\nCookie: probe=EdgePrivateMarker",
        logs + "?token=hidden",
        logs + "\n" + '{"url":"private"}',
    ])("отклоняет неполные записи и дополнительные поля журналов", (source) => {
        expect(() => checkLogs(source)).toThrow();
    });
});
