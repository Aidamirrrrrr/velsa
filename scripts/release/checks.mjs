import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

const SHA = /^[a-f0-9]{40}$/;
const IMAGE = /^sha256:[a-f0-9]{64}$/;

/** Ошибки содержат только имя этапа, а не значения переменных, вывод Docker или ответы БД. */
export class RehearsalError extends Error {}

export function requireCheck(condition, step) {
    if (!condition) throw new RehearsalError(step);
}

export function configuration(env, head, parent) {
    requireCheck(
        SHA.test(head) && head === env.RELEASE_SHA && SHA.test(parent) && parent !== head,
        "RELEASE_SHA",
    );
    requireCheck(env.DATABASE_URL === "file:/data/velsa.sqlite", "DATABASE_URL");
    const origin = env.NEXT_PUBLIC_SITE_URL;
    requireCheck(typeof origin === "string" && URL.canParse(origin), "NEXT_PUBLIC_SITE_URL");
    const url = new URL(origin);
    requireCheck(
        origin === url.origin &&
            url.protocol === "https:" &&
            !url.port &&
            /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) &&
            !/\.(?:localhost|local)$/.test(url.hostname),
        "NEXT_PUBLIC_SITE_URL",
    );
    return { head, parent, origin, database: env.DATABASE_URL };
}

/** Сверяем ID и метки объектов Docker, не доверяем имени тега. */
export function verifyPair(pair, expected, inspect) {
    requireCheck(
        pair.sha === expected && SHA.test(expected) && pair.runner !== pair.migration,
        "пара образов",
    );
    for (const role of ["runner", "migration"]) {
        const id = pair[role];
        requireCheck(IMAGE.test(id), "ID образа");
        const actual = inspect(id);
        requireCheck(
            actual.id === id && actual.sha === expected && actual.role === role,
            "метки образа",
        );
    }
}

export async function checksum(path) {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    return hash.digest("hex");
}

export async function checkArchive(path, expected) {
    requireCheck((await checksum(path)) === expected, "контрольная сумма образов");
}

/** Неверный ответ сам по себе не считается доказательством штатного отката. */
export function verifyHttp(result, origin) {
    requireCheck(
        result.home === 200 && result.sitemap === origin + "/sitemap.xml",
        "HTTP и Sitemap",
    );
    requireCheck(
        result.items?.length === 1 && result.items[0].id === "release-probe",
        "чтение через Prisma",
    );
    return { name: result.items[0].name, previous: result.previous };
}

export const BEFORE = "VelsaReleaseProbeBefore";
export const AFTER = "VelsaReleaseProbeAfter";

/** Порядок переходов один и тот же для Docker и тестового исполнителя. */
export async function rehearse(driver) {
    driver.migrate("previous", "live");
    driver.db("prepare", "live");
    requireCheck(driver.read("previous", "live").name === BEFORE, "исходный товар");
    await driver.db("backup", "live");
    driver.migrate("candidate", "live");
    const first = driver.db("journal", "live");
    driver.migrate("candidate", "live");
    requireCheck(first && first === driver.db("journal", "live"), "повторное применение миграций");
    requireCheck(driver.read("candidate", "live").name === BEFORE, "товар после миграций");
    driver.db("modify", "live");
    const updated = driver.read("candidate", "live");
    requireCheck(updated.name === AFTER, "запись кандидата");
    // Эталонный запрос обязан потерять прежний товар. Сбой сети не является этим отказом.
    requireCheck(updated.previous === 0, "контролируемый отказ");
    await driver.db("restore", "restored");
    const recovered = driver.read("previous", "restored");
    requireCheck(recovered.name === BEFORE && recovered.previous === 1, "проверка отката");
    return { migrations: "passed", http: "passed", recovery: "passed" };
}
