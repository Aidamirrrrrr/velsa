import { setTimeout as delay } from "node:timers/promises";

// Этот сценарий выполняется внутри контейнера через stdin, без публикации порта.
const port = Number(process.argv[2] ?? "3000");
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Порт стенда");
const root = "http://127.0.0.1:" + port;
const get = (path) => fetch(root + path, { redirect: "error", signal: AbortSignal.timeout(5000) });
let home;
for (let attempt = 0; attempt < 40; attempt++) {
    try {
        home = await get("/");
        break;
    } catch {
        await delay(500);
    }
}
if (!home?.ok) throw new Error("Главная не готова");
const robots = await get("/robots.txt");
if (!robots.ok) throw new Error("Нет robots.txt");
const sitemap = (await robots.text()).match(/^sitemap:\s*(\S+)/im)?.[1];
async function search(term) {
    const response = await get("/api/search-suggestions?q=" + term);
    if (!response.ok) throw new Error("Поиск недоступен");
    const { suggestions } = await response.json();
    if (!Array.isArray(suggestions)) throw new Error("Некорректный ответ");
    return suggestions;
}
const items = await search("VelsaReleaseProbe");
const previous = (await search("VelsaReleaseProbeBefore")).length;
console.log(JSON.stringify({ home: home.status, sitemap, items, previous }));
