// @vitest-environment node
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";
import { createSqliteAdapter } from "@/shared/api/sqliteAdapter";

import { initialCheckoutState } from "../model/state";

const db = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("next/headers", () => ({
    cookies: async () => ({ get: () => undefined }),
    headers: async () => new Headers({ "x-forwarded-for": "203.0.113.20" }),
}));

vi.mock("@/shared/api/prisma", () => ({
    get prisma() {
        return db.client;
    },
}));

const { createOrder } = await import("./actions");
const { resetOrderRateLimit } = await import("./orderLimiter");

const MIGRATIONS_DIR = path.resolve(process.cwd(), "prisma/migrations");

let dir: string;
let prisma: PrismaClient;

async function applyMigrations(url: string): Promise<void> {
    const adapter = await createSqliteAdapter({ url }).connect();
    try {
        for (const migration of readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort()) {
            await adapter.executeScript(
                readFileSync(path.join(MIGRATIONS_DIR, migration, "migration.sql"), "utf8"),
            );
        }
    } finally {
        await adapter.dispose();
    }
}

function orderForm(overrides: Record<string, string> = {}): FormData {
    const data = new FormData();
    data.set("name", "Анна");
    data.set("phone", "+7 900 123-45-67");
    data.set("comment", "Позвоните после обеда");
    data.set("consent", "on");
    data.set("policyVersion", "isolated-fixture");
    data.set("offerVersion", "isolated-fixture");
    data.set("offerConsent", "on");
    data.set("expectedTotal", "108000");
    data.set("idempotencyKey", crypto.randomUUID());
    data.set(
        "items",
        JSON.stringify([
            { productId: "m1", size: "160x200", quantity: 2, price: 1 },
            { productId: "p1", quantity: 1 },
        ]),
    );
    for (const [key, value] of Object.entries(overrides)) {
        data.set(key, value);
    }
    return data;
}

beforeAll(async () => {
    dir = mkdtempSync(path.join(tmpdir(), "velsa-checkout-"));
    const url = `file:${path.join(dir, "test.db")}`;
    await applyMigrations(url);
    prisma = new PrismaClient({ adapter: createSqliteAdapter({ url }) });
    db.client = prisma;

    const category = await prisma.category.create({ data: { slug: "matrasy", name: "Матрасы" } });
    await prisma.product.create({
        data: {
            id: "m1",
            slug: "virginia",
            name: "Вирджиния Премиум",
            price: 30000,
            stock: 5,
            categoryId: category.id,
            variants: { create: [{ size: "160x200", price: 52000 }] },
        },
    });
    await prisma.product.create({
        data: {
            id: "p1",
            slug: "pillow",
            name: "Подушка",
            price: 4000,
            stock: 0,
            preorder: true,
            categoryId: category.id,
        },
    });
});

afterAll(async () => {
    await prisma.$disconnect();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

beforeEach(async () => {
    vi.stubEnv("VELSA_TEST_FORMS", "isolated");
    resetOrderRateLimit();
    await prisma.order.deleteMany();
});

describe("createOrder", () => {
    it("не создаёт заказ без подтверждения показанной суммы", async () => {
        const form = orderForm();
        form.delete("expectedTotal");

        await expect(createOrder(initialCheckoutState, form)).resolves.toMatchObject({
            status: "error",
        });
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it.each(["", "0108000", "108000.0", "2147483648", "1e5"])(
        "не создаёт заказ при недействительном итоге %j",
        async (expectedTotal) => {
            const form = orderForm({ expectedTotal });

            await expect(createOrder(initialCheckoutState, form)).resolves.toMatchObject({
                status: "error",
                message: expect.stringMatching(/подтвердить сумму/),
            });
            await expect(prisma.order.count()).resolves.toBe(0);
        },
    );

    it("не принимает противоречивые дубли показанной суммы", async () => {
        const form = orderForm();
        form.append("expectedTotal", "1");

        await expect(createOrder(initialCheckoutState, form)).resolves.toMatchObject({
            status: "error",
            message: expect.stringMatching(/подтвердить сумму/),
        });
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it("при изменении цены предлагает заново добавить только оформляемые позиции", async () => {
        const result = await createOrder(
            initialCheckoutState,
            orderForm({ expectedTotal: "107000" }),
        );

        expect(result).toMatchObject({
            status: "error",
            message:
                "Цена изменилась. Вернитесь в корзину и удалите только позиции из этого заказа кнопками в их строках. Затем добавьте их заново из каталога. Перед оформлением оставьте отмеченными только нужные позиции.",
            values: { name: "Анна" },
        });
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it("не создаёт заказ при изменившейся политике или выборе чужого адреса", async () => {
        const invalid: Array<Record<string, string>> = [
            { policyVersion: "expired" },
            { offerVersion: "expired" },
            { offerVersion: "" },
            { offerConsent: "" },
            { addressId: "other" },
            { delivery: "Подмена" },
            { payment: "Неверно" },
        ];
        for (const patch of invalid) {
            const result = await createOrder(initialCheckoutState, orderForm(patch));
            expect(result.status).toBe("error");
        }
        expect(await prisma.order.count()).toBe(0);
    });
    it("повтор ключа с изменённым составом не подтверждает чужую попытку", async () => {
        const idempotencyKey = crypto.randomUUID();
        expect(
            (await createOrder(initialCheckoutState, orderForm({ idempotencyKey }))).status,
        ).toBe("success");
        expect(
            (
                await createOrder(
                    initialCheckoutState,
                    orderForm({ idempotencyKey, comment: "Другая заявка" }),
                )
            ).status,
        ).toBe("error");
        expect(await prisma.order.count()).toBe(1);
    });
    it("не резервирует товар, если при утверждённой политике нет опубликованной оферты", async () => {
        vi.stubEnv("VELSA_TEST_FORMS", "");
        vi.stubEnv(
            "VELSA_PRIVACY_JSON",
            JSON.stringify({
                approved: true,
                sections: [{ title: "Тест", paragraphs: ["Не для публикации."] }],
            }),
        );
        vi.stubEnv("VELSA_OFFER_JSON", "");
        const { legalDocument } = await import("@/shared/api/legal");
        const before = (await prisma.product.findUniqueOrThrow({ where: { id: "m1" } })).stock;
        const form = orderForm({ policyVersion: legalDocument("privacy")!.version });
        const result = await createOrder(initialCheckoutState, form);
        expect(result).toMatchObject({ status: "error", message: expect.stringMatching(/оферт/) });
        expect(await prisma.order.count()).toBe(0);
        expect((await prisma.product.findUniqueOrThrow({ where: { id: "m1" } })).stock).toBe(
            before,
        );
    });
    it("создаёт заказ с позициями по ценам из базы, а не из формы", async () => {
        const result = await createOrder(initialCheckoutState, orderForm());

        expect(result.status).toBe("success");
        const order = await prisma.order.findUniqueOrThrow({
            where: { id: result.orderId },
            include: { items: { orderBy: { productId: "asc" } } },
        });
        expect(order).toMatchObject({
            name: "Анна",
            phone: "79001234567",
            comment: "Позвоните после обеда",
            status: "new",
            policyVersion: "isolated-fixture",
            offerVersion: "isolated-fixture",
            total: 52000 * 2 + 4000,
        });
        expect(order.items).toMatchObject([
            { productId: "m1", size: "160x200", price: 52000, quantity: 2, preorder: false },
            { productId: "p1", size: null, price: 4000, quantity: 1, preorder: true },
        ]);
    });

    it("повторная отправка с тем же ключом возвращает тот же заказ", async () => {
        const key = crypto.randomUUID();

        const first = await createOrder(initialCheckoutState, orderForm({ idempotencyKey: key }));
        const second = await createOrder(initialCheckoutState, orderForm({ idempotencyKey: key }));

        expect(second).toEqual({ status: "success", orderId: first.orderId });
        await expect(prisma.order.count()).resolves.toBe(1);
    });

    it("две одновременные отправки с одним ключом создают один заказ", async () => {
        const key = crypto.randomUUID();

        const results = await Promise.all([
            createOrder(initialCheckoutState, orderForm({ idempotencyKey: key })),
            createOrder(initialCheckoutState, orderForm({ idempotencyKey: key })),
        ]);

        expect(results.map((result) => result.status)).toEqual(["success", "success"]);
        expect(results[0].orderId).toBe(results[1].orderId);
        await expect(prisma.order.count()).resolves.toBe(1);
    });

    it("возвращает ошибки полей и не создаёт заказ", async () => {
        const result = await createOrder(
            initialCheckoutState,
            orderForm({ name: "", phone: "1", consent: "" }),
        );

        expect(result.status).toBe("error");
        expect(Object.keys(result.errors ?? {}).sort()).toEqual(["consent", "name", "phone"]);
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it("не создаёт заказ, если для одной из позиций не выбран размер", async () => {
        const result = await createOrder(
            initialCheckoutState,
            orderForm({
                items: JSON.stringify([
                    { productId: "p1", quantity: 1 },
                    { productId: "m1", quantity: 1 },
                ]),
            }),
        );

        expect(result).toMatchObject({
            status: "error",
            message: expect.stringMatching(/выберите размер/i),
        });
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it("отклоняет количество сверх остатка и откатывает транзакцию", async () => {
        const result = await createOrder(
            initialCheckoutState,
            orderForm({
                items: JSON.stringify([{ productId: "m1", size: "160x200", quantity: 6 }]),
            }),
        );

        expect(result).toMatchObject({
            status: "error",
            message: expect.stringMatching(/не больше 5/),
        });
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it("отклоняет подменённый состав и некорректный ключ", async () => {
        const broken = await createOrder(initialCheckoutState, orderForm({ items: "не json" }));
        const badKey = await createOrder(initialCheckoutState, orderForm({ idempotencyKey: "1" }));

        expect(broken.status).toBe("error");
        expect(badKey.status).toBe("error");
        await expect(prisma.order.count()).resolves.toBe(0);
    });

    it("ограничивает частоту заказов с одного адреса", async () => {
        for (let index = 0; index < 5; index += 1) {
            expect((await createOrder(initialCheckoutState, orderForm())).status).toBe("success");
        }

        const blocked = await createOrder(initialCheckoutState, orderForm());

        expect(blocked).toMatchObject({
            status: "error",
            message: expect.stringMatching(/Слишком много/),
        });
    });
});
