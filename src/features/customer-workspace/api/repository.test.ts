// @vitest-environment node
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { storefrontDb } from "../../../../tests/support/storefrontDb";
import { sessionTag } from "@/shared/api/verifiedAccount";
import { changeAddress, customerWorkspace } from "./repository";

let fixture: Awaited<ReturnType<typeof storefrontDb>>;
let a: string, b: string;
const address = "Тестовый город, дом 1";
function form(hash: string, overrides: Record<string, string> = {}) {
    const data = new FormData();
    Object.entries({
        sessionTag: sessionTag(hash, "account"),
        op: "save",
        address,
        consent: "on",
        policyVersion: "isolated-fixture",
        ...overrides,
    }).forEach(([key, value]) => data.set(key, value));
    return data;
}

beforeEach(async () => {
    vi.stubEnv("VELSA_TEST_FORMS", "isolated");
    fixture = await storefrontDb();
    a = (await fixture.session("first", "first@example.test")).tokenHash;
    b = (await fixture.session("second", "second@example.test")).tokenHash;
});
afterEach(async () => {
    vi.unstubAllEnvs();
    await fixture.dispose();
});

describe("Адреса и история покупателя", () => {
    it("не объединяет заказы разных людей и гостя с одинаковым номером", async () => {
        const { db } = fixture;
        for (const [index, hash] of [a, b, null].entries()) {
            const customerId = hash
                ? (await db.customerSession.findUniqueOrThrow({ where: { tokenHash: hash } }))
                      .customerId
                : null;
            await db.order.create({
                data: {
                    customerId,
                    idempotencyKey: "key-" + index,
                    name: "Тест",
                    phone: "79000000000",
                    total: 100 + index,
                },
            });
        }
        const first = await customerWorkspace(db, a);
        expect(first?.orders).toHaveLength(1);
        expect(first?.orders[0].total).toBe(100);
        expect(JSON.stringify(first)).not.toMatch(/key-|790000|@example/);
        expect((await customerWorkspace(db, b))?.orders[0].total).toBe(101);
        expect(await customerWorkspace(db, null)).toBeNull();
    });
    it("требует текущую редакцию, не добавляет дубликаты, не разрешает чужое удаление", async () => {
        const { db } = fixture;
        expect(await changeAddress(db, a, form(a, { policyVersion: "старое" }))).toBe("consent");
        expect(await changeAddress(db, a, form(a, { address: "<html>" }))).toBe("invalid");
        expect(await changeAddress(db, a, form(a))).toBe("saved");
        expect(await changeAddress(db, a, form(a))).toBe("saved");
        expect(await db.customerAddress.count()).toBe(1);
        const id = (await db.customerAddress.findFirstOrThrow()).id;
        const del = { op: "delete", addressId: id };
        expect((await customerWorkspace(db, b))?.addresses).toEqual([]);
        expect(await changeAddress(db, b, form(a, del))).toBe("denied");
        expect(await changeAddress(db, b, form(b, del))).toBe("denied");
        expect(await changeAddress(db, a, form(a, del))).toBe("deleted");
        expect(await db.customerAddress.count()).toBe(0);
        await db.customerSession.delete({ where: { tokenHash: a } });
        expect(await changeAddress(db, a, form(a))).toBe("denied");
    });
});
