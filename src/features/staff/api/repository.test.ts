// @vitest-environment node
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { storefrontDb } from "../../../../tests/support/storefrontDb";
import { digest } from "@/shared/api/customerSession";
import { staffRole, sessionTag } from "@/shared/api/verifiedAccount";
import { transition, staffQueue } from "./repository";
import { activityEventsLink, filters, pageSize, staffLink } from "../model/filters";

let fixture: Awaited<ReturnType<typeof storefrontDb>>;
const manager = digest("manager"),
    owner = digest("owner"),
    buyer = digest("buyer");
let orderId: string;
function form(id: string, hash = manager, entity = "order", previous = "new", next = "confirmed") {
    const form = new FormData();
    Object.entries({ id, entity, previous, next, sessionTag: sessionTag(hash, "staff") }).forEach(
        ([k, v]) => form.set(k, v),
    );
    return form;
}

beforeEach(async () => {
    vi.stubEnv(
        "VELSA_STAFF_DIRECTORY",
        JSON.stringify([
            { email: "manager@example.test", role: "manager" },
            { email: "owner@example.test", role: "owner" },
        ]),
    );
    fixture = await storefrontDb();
    for (const role of ["manager", "owner", "buyer"])
        await fixture.session(role, role + "@example.test");
    const { db } = fixture;
    await db.category.create({ data: { id: "category", name: "Тест", slug: "test" } });
    await db.product.create({
        data: { id: "p", slug: "item", categoryId: "category", name: "Тест", price: 50, stock: 3 },
    });
    orderId = String(
        (
            await db.order.create({
                data: {
                    idempotencyKey: "secret-key",
                    name: "Тест",
                    phone: "79000000000",
                    total: 100,
                    items: {
                        create: [
                            { productId: "p", name: "Тест", price: 50, quantity: 1, size: "small" },
                            { productId: "p", name: "Тест", price: 50, quantity: 1, size: "large" },
                        ],
                    },
                },
            })
        ).id,
    );
    await db.callbackRequest.create({
        data: {
            id: "request-a",
            name: "Тест",
            phone: "79000000001",
            source: "partners",
            dedupeKey: "secret-dedupe",
        },
    });
});

afterEach(async () => {
    vi.unstubAllEnvs();
    await fixture.dispose();
});

describe("Защищённая обработка", () => {
    it("не доверяет самоназначению роли, старой сессии, отзыву и незаполненному списку", async () => {
        const { db } = fixture;
        expect(staffRole("buyer@example.test")).toBeNull();
        expect(staffRole("owner@example.test", "{}")).toBeNull();
        expect(
            staffRole(
                "owner@example.test",
                '[{"role":"owner","email":"owner@example.test"},{"role":"owner","email":"owner@example.test"}]',
            ),
        ).toBeNull();
        for (const hash of [buyer, null, digest("bad")]) {
            expect(await staffQueue(db, hash, {})).toBeNull();
            expect(await transition(db, hash, form(orderId, hash ?? ""))).toBe("denied");
        }
        expect(await transition(db, owner, form(orderId, manager))).toBe("denied");
        expect(
            await transition(db, manager, form(orderId, manager, "order", "new", "completed")),
        ).toBe("denied");
        expect(await staffQueue(db, manager, { tab: "events" })).toBeNull();
        expect(await staffQueue(db, manager, { tab: "activity" })).toBeNull();
        await db.customerSession.delete({ where: { tokenHash: manager } });
        expect(await transition(db, manager, form(orderId))).toBe("denied");
        vi.stubEnv("VELSA_STAFF_DIRECTORY", "");
        expect(await staffQueue(db, owner, {})).toBeNull();
        expect(await db.staffEvent.count()).toBe(0);
    });
    it("два запроса дают один переход и одно неизменяемое событие без персональных данных", async () => {
        const { db } = fixture;
        const results = await Promise.all([
            transition(db, manager, form(orderId)),
            transition(db, owner, form(orderId, owner)),
        ]);
        expect(results.sort()).toEqual(["ok", "stale"]);
        expect((await db.product.findUniqueOrThrow({ where: { id: "p" } })).stock).toBe(1);
        const events = await db.staffEvent.findMany();
        expect(events).toHaveLength(1);
        expect(events[0]).toMatchObject({
            entity: "order",
            action: "order.status",
            entityId: orderId,
            previous: "new",
            next: "confirmed",
        });
        expect(JSON.stringify(events)).not.toMatch(/secret|790000|@example|Тест/);
        await expect(db.staffEvent.updateMany({ data: { role: "manager" } })).rejects.toThrow();
        await expect(db.staffEvent.deleteMany()).rejects.toThrow();
        expect(await db.staffEvent.count()).toBe(1);
    });
    it("ошибка журнала откатывает изменение статуса", async () => {
        const { db } = fixture;
        await db.$executeRawUnsafe(
            "CREATE TRIGGER test_fail BEFORE INSERT ON staff_events BEGIN SELECT RAISE(ABORT,'test'); END",
        );
        await expect(transition(db, manager, form(orderId))).rejects.toThrow();
        expect((await db.order.findFirstOrThrow()).status).toBe("new");
        expect((await db.product.findUniqueOrThrow({ where: { id: "p" } })).stock).toBe(3);
        expect(await db.staffEvent.count()).toBe(0);
    });
    it("владелец получает сводку из тех же событий, только за заданный период и по указанным фильтрам", async () => {
        const { db } = fixture;
        expect(await staffQueue(db, owner, { tab: "activity" })).toMatchObject({
            rows: [],
            more: false,
        });
        expect(await transition(db, manager, form(orderId))).toBe("ok");
        expect(
            await transition(
                db,
                manager,
                form(orderId, manager, "order", "confirmed", "completed"),
            ),
        ).toBe("ok");
        expect(
            await transition(db, owner, form("request-a", owner, "request", "new", "processed")),
        ).toBe("ok");
        const result = await staffQueue(db, owner, { tab: "activity", entity: "order" });
        if (result?.tab !== "activity") throw Error("Нет сводки");
        expect(result.rows).toHaveLength(1);
        const [row] = result.rows;
        expect(row._count._all).toBe(2);
        const url = new URL(activityEventsLink(result.filters, row), "https://example.test");
        const data = await staffQueue(db, owner, Object.fromEntries(url.searchParams));
        if (data?.tab !== "events") throw Error("Нет журнала");
        expect(data.rows).toHaveLength(2);
        expect(
            await staffQueue(db, owner, { tab: "activity", from: "2020-01-01", to: "2020-01-02" }),
        ).toMatchObject({ rows: [] });
        expect(
            await staffQueue(db, manager, { tab: "requests", status: "processed" }),
        ).toMatchObject({ rows: [{ id: "request-a" }] });
        expect(await staffQueue(db, manager, { tab: "orders", status: "new" })).toMatchObject({
            rows: [],
        });
    });
    it("разделяет роли одного сотрудника и сохраняет выборку журнала на каждой странице", async () => {
        const { db } = fixture;
        const search = {
            tab: "activity",
            actor: "staff-a",
            entity: "order",
            from: "2026-03-01",
            to: "2026-03-01",
        };
        const event = {
            actorId: search.actor,
            role: "manager",
            entity: search.entity,
            action: "order.status",
            previous: "new",
            next: "confirmed",
            createdAt: new Date("2026-03-01T00:00:00.000Z"),
        };
        await db.staffEvent.createMany({
            data: [
                ...Array.from({ length: pageSize + 1 }, () => event),
                { ...event, role: "owner", createdAt: new Date("2026-03-01T23:59:59.999Z") },
                { ...event, actorId: "staff-b" },
                { ...event, createdAt: new Date("2026-03-02T00:00:00.000Z") },
            ].map((row, i) => ({ ...row, entityId: String(i + 1), requestId: "op-" + i })),
        });
        const summary = await staffQueue(db, owner, search);
        if (summary?.tab !== "activity") throw Error("Нет сводки");
        expect(summary.rows).toMatchObject([
            { role: "manager", _count: { _all: pageSize + 1 } },
            { role: "owner", _count: { _all: 1 } },
        ]);
        const selection = { ...search, actorRole: "manager" };
        expect(await staffQueue(db, owner, selection)).toMatchObject({ rows: [summary.rows[0]] });
        const url = new URL(
            activityEventsLink(summary.filters, summary.rows[0]),
            "https://example.test",
        );
        const journal = await staffQueue(db, owner, Object.fromEntries(url.searchParams));
        if (journal?.tab !== "events") throw Error("Нет журнала");
        expect(journal.more).toBe(true);
        const page = new URL(staffLink(journal.filters, { page: 2 }), "https://example.test");
        const second = await staffQueue(db, owner, Object.fromEntries(page.searchParams));
        if (second?.tab !== "events") throw Error("Нет продолжения журнала");
        expect(second.more).toBe(false);
        const rows = [...journal.rows, ...second.rows];
        expect(rows).toHaveLength(summary.rows[0]._count._all);
        expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
        for (const row of rows) expect(row).toMatchObject(event);
        expect(await staffQueue(db, manager, selection)).toBeNull();
    });
    it("отвергает ошибочные даты, повторяющиеся поля, лишние статусы и некорректные страницы", () => {
        for (const input of [
            { page: "0" },
            { page: "10001" },
            { from: "2027-02-29" },
            { to: "2020-01-01", from: "2021-01-01" },
            { tab: ["events", "requests"] },
            { id: "-1" },
            { tab: "events", action: "wrong" },
            { tab: "activity", actorRole: "buyer" },
            { tab: "events", actorRole: ["manager", "owner"] },
            { tab: "orders", actorRole: "owner" },
            { status: "__proto__" },
        ]) {
            expect(filters(input)).toBeNull();
        }
    });
});

describe("Остатки при подтверждении заказа", () => {
    it("подтверждает только один из двух конкурирующих заказов по последним экземплярам", async () => {
        const { db } = fixture;
        const second = await db.order.create({
            data: {
                name: "Тест",
                phone: "123",
                total: 100,
                idempotencyKey: "second",
                items: { create: { productId: "p", name: "Тест", price: 50, quantity: 2 } },
            },
        });
        const results = await Promise.all([
            transition(db, manager, form(orderId)),
            transition(db, owner, form(String(second.id), owner)),
        ]);
        expect(results.sort()).toEqual(["ok", "stock"]);
        expect(await db.staffEvent.count()).toBe(1);
        expect(await db.order.count({ where: { status: "new", stockApplied: false } })).toBe(1);
        expect((await db.product.findFirstOrThrow()).stock).toBe(1);
    });
    it("возвращает только списанные позиции, не меняет предзаказ и исключает повтор", async () => {
        const { db } = fixture;
        await db.product.create({
            data: {
                id: "advance",
                slug: "advance",
                categoryId: "category",
                name: "Предзаказ",
                price: 30,
                stock: 0,
                preorder: true,
            },
        });
        await db.orderItem.create({
            data: {
                orderId: Number(orderId),
                productId: "advance",
                name: "Предзаказ",
                preorder: true,
                price: 30,
                quantity: 1,
            },
        });
        expect(await transition(db, manager, form(orderId))).toBe("ok");
        expect((await db.product.findUniqueOrThrow({ where: { id: "p" } })).stock).toBe(1);
        const cancel = () =>
            transition(db, manager, form(orderId, manager, "order", "confirmed", "cancelled"));
        expect(await cancel()).toBe("ok");
        expect(await cancel()).toBe("stale");
        expect((await db.product.findUniqueOrThrow({ where: { id: "p" } })).stock).toBe(3);
        expect((await db.product.findUniqueOrThrow({ where: { id: "advance" } })).stock).toBe(0);
        expect(await db.staffEvent.count()).toBe(2);
    });
    it("не увеличивает остаток при отмене нового заказа или старой записи без списания", async () => {
        const { db } = fixture;
        expect(
            await transition(db, manager, form(orderId, manager, "order", "new", "cancelled")),
        ).toBe("ok");
        await db.order.update({ where: { id: Number(orderId) }, data: { status: "confirmed" } });
        expect(
            await transition(
                db,
                manager,
                form(orderId, manager, "order", "confirmed", "cancelled"),
            ),
        ).toBe("ok");
        expect((await db.product.findFirstOrThrow()).stock).toBe(3);
    });
    it("откатывает весь заказ при исчезновении второй позиции", async () => {
        const { db } = fixture;
        await db.orderItem.create({
            data: {
                orderId: Number(orderId),
                productId: "z",
                name: "Удалён",
                price: 10,
                quantity: 1,
            },
        });
        expect(await transition(db, manager, form(orderId))).toBe("stock");
        expect(await db.staffEvent.count()).toBe(0);
        expect((await db.order.findFirstOrThrow()).status).toBe("new");
        expect((await db.product.findFirstOrThrow()).stock).toBe(3);
    });
});
