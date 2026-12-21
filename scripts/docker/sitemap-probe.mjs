import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const { CI, DATABASE_URL, NODE_ENV, PORT, VELSA_SITEMAP_SMOKE } = process.env;
assert.equal(VELSA_SITEMAP_SMOKE, "1", "Use the isolated production smoke");
assert.equal(NODE_ENV, "production");
assert.match(DATABASE_URL ?? "", /^file:\//);
const file = fileURLToPath(DATABASE_URL);
const testDirectory = dirname(file);
const isDockerVolume = CI === "1" && file === "/data/velsa.sqlite";
const isTemporaryDatabase =
    dirname(testDirectory) === realpathSync(tmpdir()) &&
    /^velsa-sitemap-[a-zA-Z0-9]{6}$/.test(basename(testDirectory)) &&
    basename(file) === "test.sqlite";
assert.ok(isDockerVolume || isTemporaryDatabase, "Use only the isolated smoke SQLite");
assert.equal(file, realpathSync(file), "The smoke SQLite must not be a symlink");
assert.match(PORT ?? "", /^[1-9]\d{3,4}$/);
assert.ok(Number(PORT) >= 1024 && Number(PORT) <= 65535);

const slug = "smoke-sitemap-fresh-product";
const category = "smoke-sitemap-category";
const lastmod = "2026-01-02T03:04:05.000Z";
const endpoint = `http://127.0.0.1:${PORT}/sitemap.xml`;

async function sitemapEntries() {
    const response = await fetch(endpoint, {
        redirect: "error",
        signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /xml/);
    const xml = await response.text();
    assert.match(xml, /<urlset\b/);
    return xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];
}

const db = new Database(file, { fileMustExist: true, timeout: 5000 });
let inserted = false;
try {
    for (const table of ["categories", "products"]) {
        assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0);
    }
    const before = await sitemapEntries();
    const homepage = before
        .map((entry) => entry.match(/<loc>([^<]+)<\/loc>/)?.[1])
        .find((location) => location && /^https?:\/\/[^/?#]+\/$/.test(location));
    assert.ok(homepage, "Expected the absolute homepage URL in sitemap");
    const absoluteProduct = new URL("/product/" + slug, homepage).href;
    const matchesProduct = (entry) => entry.includes(`<loc>${absoluteProduct}</loc>`);
    assert.ok(!before.some(matchesProduct), "Product exists before insertion");
    db.transaction(() => {
        db.prepare('INSERT INTO categories (id, slug, name, "updatedAt") VALUES (?, ?, ?, ?)').run(
            category,
            category,
            "Категория smoke",
            lastmod,
        );
        db.prepare(
            'INSERT INTO products (id, slug, name, price, stock, "categoryId", "updatedAt") VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run(slug, slug, "Тестовый товар sitemap", 100, 1, category, lastmod);
    })();
    inserted = true;
    const entries = (await sitemapEntries()).filter(matchesProduct);
    assert.equal(entries.length, 1, "Fresh product must appear without rebuilding");
    assert.ok(entries[0].includes(`<lastmod>${lastmod}</lastmod>`));
    console.log("Sitemap smoke: product and lastmod appeared without rebuilding or restarting.");
} finally {
    try {
        if (inserted) {
            db.transaction(() => {
                db.prepare("DELETE FROM products WHERE id = ?").run(slug);
                db.prepare("DELETE FROM categories WHERE id = ?").run(category);
            })();
        }
    } finally {
        db.close();
    }
}
