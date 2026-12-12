import assert from "node:assert/strict";
import { request as http } from "node:http";
import { request as https } from "node:https";
import { setTimeout as delay } from "node:timers/promises";

const host = "velsa.test";
const marker = "EdgePrivateMarker";

// Имя для проверки сертификата не меняется при подстановке чужого HTTP Host.
export function client(ca, hostname = host, httpPort = 8080, httpsPort = 8443) {
    return function send(
        path,
        { plain = false, trusted = true, name = host, authority = host, headers = {}, body } = {},
    ) {
        return new Promise((resolve, reject) => {
            const request = (plain ? http : https)(
                {
                    hostname,
                    port: plain ? httpPort : httpsPort,
                    method: body ? "POST" : "GET",
                    path,
                    agent: false,
                    headers: { Host: authority, ...headers },
                    servername: name,
                    ca: trusted ? ca : [],
                    rejectUnauthorized: true,
                    signal: AbortSignal.timeout(6000),
                },
                (response) => {
                    const address = response.socket.localAddress;
                    let data = "";
                    response.setEncoding("utf8");
                    response.on("data", (chunk) => {
                        data += chunk;
                    });
                    response.on("error", reject);
                    response.on("end", () =>
                        resolve({
                            status: response.statusCode,
                            headers: response.headers,
                            address,
                            data,
                        }),
                    );
                },
            );
            request.on("error", reject);
            request.end(body);
        });
    };
}

export async function boundary(send) {
    const path = "/catalog?token=" + marker;
    const redirect = await send(path, { plain: true });
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.location, "https://" + host + path);
    for (const plain of [true, false]) {
        const rejected = await send(path, { plain, authority: "foreign.test" });
        assert.equal(rejected.status, 421);
        assert.equal(rejected.headers.location, undefined);
    }
    await assert.rejects(send("/", { trusted: false }), {
        code: /^(?:UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT_LOCALLY|SELF_SIGNED_CERT_IN_CHAIN)$/,
    });
    await assert.rejects(send("/", { name: "foreign.test" }), {
        code: "ERR_TLS_CERT_ALTNAME_INVALID",
    });

    const response = await send("/__edge/headers?probe=" + marker, {
        headers: {
            "X-Forwarded-For": "192.0.2.1, 192.0.2.2",
            "X-Real-IP": "192.0.2.3",
            "X-Forwarded-Proto": "http",
            "X-Forwarded-Port": "80",
            "X-Forwarded-Host": "foreign.test",
            Forwarded: "host=foreign.test",
            Cookie: "probe=" + marker,
            Authorization: "Bearer " + marker,
        },
        body: marker,
    });
    assert.equal(response.status, 200);
    assert.ok(response.address);
    assert.deepEqual(JSON.parse(response.data), {
        host,
        address: response.address,
        real: response.address,
        origin: host,
        scheme: "https",
        port: "443",
    });
}

const search = "/api/search-suggestions?q=VelsaReleaseProbeBefore";

export async function verifySite(send) {
    const home = await send("/");
    assert.equal(home.status, 200);
    assert.equal(home.headers["x-content-type-options"], "nosniff");
    const login = await send("/login");
    assert.equal(login.status, 200);
    assert.match(login.headers["x-robots-tag"] ?? "", /\bnoindex\b/i);
    assert.match(login.headers["cache-control"] ?? "", /\bno-store\b/i);
    const robots = await send("/robots.txt");
    assert.equal(robots.status, 200);
    assert.match(robots.data, /^sitemap:\s*https:\/\/velsa\.test\/sitemap\.xml\s*$/im);
    const result = await send(search);
    assert.equal(result.status, 200);
    const suggestions = JSON.parse(result.data).suggestions;
    assert.equal(suggestions.length, 1);
    assert.equal(suggestions[0].id, "release-probe");
    assert.equal(suggestions[0].name, "VelsaReleaseProbeBefore");
}

export async function unavailable(send) {
    const response = await send(search + "&probe=" + marker);
    assert.ok([502, 504].includes(response.status));
}

// Повторяем только ожидание запуска, а не утверждения о содержимом ответов.
export async function check(phase, send) {
    if (phase === "outage") return unavailable(send);
    assert.ok(["ready", "recovered"].includes(phase));
    for (let n = 0; n < 40; n++) {
        const response = await send("/").catch((error) => {
            if (error.code !== "ECONNREFUSED") throw error;
        });
        if (response?.status === 200) break;
        await delay(500);
    }
    await verifySite(send);
    if (phase === "ready") await boundary(send);
}
