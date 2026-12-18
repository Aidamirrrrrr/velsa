// @vitest-environment node
import { randomUUID } from "node:crypto";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { storefrontDb } from "../../../../tests/support/storefrontDb";
import { sessionTag } from "@/shared/api/verifiedAccount";
import { digest } from "@/shared/api/customerSession";
import { staffQueue } from "./repository";
import { writeStaffRecord } from "./management";

const employee = digest("manager"),
    buyer = digest("buyer"),
    owner = digest("owner");
let fixture: Awaited<ReturnType<typeof storefrontDb>>;
let orderId: string;
const fields = {
    op: "create",
    slug: "test-model",
    name: "Тестовая модель",
    stock: "4",
    categoryId: "m",
    description: "Текст",
    variants: "80×190: 17500\n160×200: 19600",
    heightCm: "19",
    maxLoadKg: "110",
    firmness: "Мягкая",
    confirm: "on",
};
function form(overrides: Record<string, string> = {}, hash = employee) {
    const form = new FormData();
    Object.entries({
        ...fields,
        requestId: randomUUID(),
        sessionTag: sessionTag(hash, "staff"),
        ...overrides,
    }).forEach(([k, v]) => form.set(k, v));
    return form;
}
beforeEach(async () => {
    vi.stubEnv(
        "VELSA_STAFF_DIRECTORY",
        JSON.stringify([
            { role: "manager", email: "manager@example.test" },
            { role: "owner", email: "owner@example.test" },
        ]),
    );
    fixture = await storefrontDb();
    for (const role of ["manager", "buyer", "owner"])
        await fixture.session(role, role + "@example.test");
    const { db } = fixture;
    await db.category.create({ data: { id: "m", slug: "m", name: "Матрасы" } });
    orderId = String(
        (
            await db.order.create({
                data: {
                    name: "Тест",
                    phone: "79000000000",
                    total: 100,
                    idempotencyKey: "test-order",
                },
            })
        ).id,
    );
});
afterEach(async () => {
    vi.unstubAllEnvs();
    await fixture.dispose();
});
describe("Управление каталогом и заметками", () => {
    it("проверяет роль, область сессии, поля, дубли размеров и категорию до записи", async () => {
        const { db } = fixture;
        expect(await writeStaffRecord(db, employee, form({}, buyer))).toBe("denied");
        expect(await writeStaffRecord(db, buyer, form({}, buyer))).toBe("denied");
        expect(await staffQueue(db, buyer, { tab: "products" })).toBeNull();
        for (const patch of [
            { stock: "-5" },
            { variants: "80×190: 0" },
            { slug: "../staff" },
            { confirm: "" },
            { name: "<svg>" },
            { categoryId: "missing" },
            { variants: "80x190: 10\n80×190: 20" },
            { variants: "" },
            { variants: "80×190: 99999999999" },
            { heightCm: "-1" },
            { preorder: "yes" },
        ] as Array<Record<string, string>>) {
            expect(await writeStaffRecord(db, employee, form(patch))).toBe("invalid");
        }
        expect(await db.product.count()).toBe(0);
        expect(await db.staffEvent.count()).toBe(0);
    });
    it("создаёт товар, меняет размеры и цены атомарно, журнал отражает только успешные мутации", async () => {
        const { db } = fixture;
        const first = form();
        expect(await writeStaffRecord(db, employee, first)).toBe("saved");
        expect(await writeStaffRecord(db, employee, first)).toBe("stale");
        expect(await writeStaffRecord(db, employee, form())).toBe("duplicate");
        const list = await staffQueue(db, employee, { tab: "products", id: "test-model" });
        if (list?.tab !== "products") throw Error("Нет списка");
        const product = list.rows[0];
        expect(product.variants).toHaveLength(2);
        const patch = {
            op: "edit",
            id: product.id,
            revision: product.revision,
            variants: "80×190: 19000\n120×200: 23000",
            stock: "3",
        };
        expect(await writeStaffRecord(db, employee, form(patch))).toBe("saved");
        expect(await writeStaffRecord(db, employee, form(patch))).toBe("stale");
        const current = await db.product.findFirstOrThrow({
            include: { variants: { orderBy: { sortOrder: "asc" } } },
        });
        expect(current).toMatchObject({
            name: fields.name,
            stock: 3,
            price: 19000,
            variants: [
                { size: "80×190", price: 19000 },
                { size: "120×200", price: 23000 },
            ],
        });
        expect(await staffQueue(db, owner, { tab: "activity", entity: "product" })).toMatchObject({
            rows: [
                { action: "product.create", _count: { _all: 1 } },
                { action: "product.edit", _count: { _all: 1 } },
            ],
        });
        expect(
            await staffQueue(db, owner, {
                tab: "events",
                entity: "product",
                action: "product.edit",
            }),
        ).toMatchObject({ rows: [{ action: "product.edit", entityId: current.id }] });
        expect(await staffQueue(db, employee, { tab: "activity", entity: "product" })).toBeNull();
    });
    it("не перезаписывает остаток после обработки заказа и откатывает сбой журнала", async () => {
        const { db } = fixture;
        expect(await writeStaffRecord(db, employee, form())).toBe("saved");
        const list = await staffQueue(db, employee, { tab: "products" });
        if (list?.tab !== "products") throw Error("Нет списка");
        const { id, revision } = list.rows[0];
        await db.product.update({ where: { id }, data: { stock: { decrement: 1 } } });
        expect(await writeStaffRecord(db, employee, form({ op: "edit", id, revision }))).toBe(
            "stale",
        );
        expect((await db.product.findFirstOrThrow()).stock).toBe(3);
        await db.$executeRawUnsafe(
            "CREATE TRIGGER test_fail BEFORE INSERT ON staff_events BEGIN SELECT RAISE(ABORT,'test'); END",
        );
        await expect(writeStaffRecord(db, employee, form({ slug: "another" }))).rejects.toThrow();
        await expect(
            writeStaffRecord(db, employee, form({ op: "note", id: orderId, content: "Текст" })),
        ).rejects.toThrow();
        expect(await db.product.count()).toBe(1);
        expect(await db.orderNote.count()).toBe(0);
    });
    it("привязывает заметку к сотруднику, не копирует её в журнал и не доступна покупателю", async () => {
        const { db } = fixture;
        const note = { op: "note", id: orderId, content: "Служебное уточнение по товару" };
        expect(await writeStaffRecord(db, buyer, form(note, buyer))).toBe("denied");
        expect(await writeStaffRecord(db, employee, form({ ...note, id: "0" }))).toBe("invalid");
        const payload = form(note);
        expect(await writeStaffRecord(db, employee, payload)).toBe("saved");
        expect(await writeStaffRecord(db, employee, payload)).toBe("stale");
        const events = await db.staffEvent.findMany();
        expect(events).toHaveLength(1);
        expect(events[0].action).toBe("order.note");
        expect(JSON.stringify(events)).not.toContain(note.content);
        expect(await staffQueue(db, employee, { tab: "orders", id: orderId })).toMatchObject({
            rows: [{ notes: [{ content: note.content }] }],
        });
        expect(await staffQueue(db, buyer, { tab: "orders", id: orderId })).toBeNull();
    });
});
