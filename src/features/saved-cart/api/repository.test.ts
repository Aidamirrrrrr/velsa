// @vitest-environment node
import { it, expect, describe, beforeEach, afterEach } from "vitest";
import { storefrontDb } from "../../../../tests/support/storefrontDb";
import { executeCart, savedStatus } from "./repository";

let fixture: Awaited<ReturnType<typeof storefrontDb>>;
let a: string, b: string, other: string;
const lines = JSON.stringify([
    { productId: "m", size: "S", quantity: 2, price: 1, phone: "ignore" },
    { productId: "m", size: "L", quantity: 1 },
]);
const save = { op: "save", lines } as const;
beforeEach(async () => {
    fixture = await storefrontDb();
    const { db, session } = fixture;
    a = (await session("first", "a@example.test")).tokenHash;
    b = (await session("second", "a@example.test")).tokenHash;
    other = (await session("other", "b@example.test")).tokenHash;
    await db.product.create({
        data: {
            id: "m",
            slug: "m",
            name: "Матрас",
            stock: 4,
            price: 50,
            preorder: true,
            category: { create: { name: "Матрасы", slug: "mattresses" } },
            variants: {
                create: [
                    { size: "S", price: 50 },
                    { size: "L", price: 70 },
                ],
            },
        },
    });
});
afterEach(() => fixture.dispose());

describe("Личная корзина на двух устройствах", () => {
    it("сверяет сессию, хранит минимум данных и защищает перезапись", async () => {
        const { db } = fixture;
        const original = (await savedStatus(db, a))!;
        expect((await executeCart(db, a, original, save)).status).toBe("saved");
        const persisted = (await db.savedCart.findFirstOrThrow()).lines;
        expect(JSON.parse(persisted)).toEqual([
            { productId: "m", size: "S", quantity: 2 },
            { productId: "m", size: "L", quantity: 1 },
        ]);
        expect((await executeCart(db, a, original, save)).status).toBe("stale");
        const x = (await savedStatus(db, b))!;
        expect(x.revision).toBeTruthy();
        expect((await savedStatus(db, other))?.revision).toBeNull();
        expect((await executeCart(db, other, x, { op: "preview" })).status).toBe("denied");
        expect((await executeCart(db, other, x, { op: "delete" })).status).toBe("denied");
        expect((await executeCart(db, b, x, { op: "preview" })).status).toBe("preview");
        await db.customerSession.delete({ where: { tokenHash: b } });
        expect((await executeCart(db, b, x, { op: "restore", fingerprint: "old" })).status).toBe(
            "denied",
        );
        expect(
            (await executeCart(db, a, (await savedStatus(db, a))!, { op: "delete" })).status,
        ).toBe("deleted");
        expect(await db.savedCart.count()).toBe(0);
    });
    it("изменение цены и общего остатка требует повторного подтверждения, ноль не очищает локальную корзину", async () => {
        const { db } = fixture;
        await executeCart(db, a, (await savedStatus(db, a))!, save);
        const x = (await savedStatus(db, b))!;
        const seen = await executeCart(db, b, x, { op: "preview" });
        if (seen.status !== "preview") throw Error("Ожидался состав");
        await db.productVariant.updateMany({ where: { size: "S" }, data: { price: 64 } });
        await db.product.update({ where: { id: "m" }, data: { stock: 1 } });
        const fresh = await executeCart(db, b, x, {
            op: "restore",
            fingerprint: seen.preview.fingerprint,
        });
        if (fresh.status !== "preview") throw Error("Нужна повторная проверка");
        expect(fresh.preview).toMatchObject({
            unavailable: 1,
            reduced: 1,
            items: [{ price: 64, size: "S", quantity: 1 }],
        });
        expect(
            (await executeCart(db, b, x, { op: "restore", fingerprint: fresh.preview.fingerprint }))
                .status,
        ).toBe("restored");
        await db.product.update({ where: { id: "m" }, data: { stock: 0, preorder: true } });
        expect(await executeCart(db, b, x, { op: "preview" })).toMatchObject({
            preview: { items: [{ quantity: 2 }, { quantity: 1 }] },
        });
        await db.product.deleteMany();
        expect(
            await executeCart(db, b, x, { op: "restore", fingerprint: fresh.preview.fingerprint }),
        ).toMatchObject({ status: "preview", preview: { items: [], unavailable: 2 } });
    });
    it("снимок истёк, сессия действительна: старую версию не читает и не перезаписывает", async () => {
        const { db } = fixture;
        const now = new Date("2026-02-01T00:00:00Z");
        const expiry = new Date(now.getTime() + 30 * 86400000);
        await executeCart(db, a, (await savedStatus(db, a, now))!, save, () => now);
        const current = (await savedStatus(db, b, now))!;
        expect(current.expiresAt).toBe(expiry.toISOString());
        expect((await executeCart(db, b, current, { op: "preview" }, () => expiry)).status).toBe(
            "stale",
        );
        expect(await db.savedCart.count()).toBe(0);
    });
    it("отказывает при неверном размере, дубле, количестве или отсутствии сессии", async () => {
        const { db } = fixture,
            x = (await savedStatus(db, a))!;
        for (const input of [
            "[]",
            lines.replace('"S"', '"X"'),
            lines.replace('"L"', '"S"'),
            lines.replace('"quantity":2', '"quantity":99'),
        ]) {
            expect((await executeCart(db, a, x, { op: "save", lines: input })).status).toBe(
                "invalid",
            );
        }
        expect((await executeCart(db, null, x, save)).status).toBe("denied");
        expect(await db.savedCart.count()).toBe(0);
    });
});
