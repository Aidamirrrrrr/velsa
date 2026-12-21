import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { accountIdentity, sessionTag } from "@/shared/api/verifiedAccount";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";
import { nextStatuses } from "@/shared/lib/orderStatus";
import { productFields, toEditableProduct } from "./management";
import { filters, pageSize, type Search } from "../model/filters";

export type Result = "idle" | "ok" | "denied" | "stale" | "stock" | "unavailable";

class InventoryConflict extends Error {}

/** Вызов только после успешной смены статуса в той же транзакции.
 * Идентификаторы и количество берутся из неизменяемого состава заказа, не из формы.
 * Исключение откатывает и уже изменённые строки, и сам переход. */
async function adjustInventory(
    tx: Prisma.TransactionClient,
    id: number,
    previous: string,
    next: string,
) {
    const debit = previous === "new" && next === "confirmed";
    if (!debit && !(previous === "confirmed" && next === "cancelled")) return;
    const order = await tx.order.findUniqueOrThrow({
        where: { id },
        select: {
            stockApplied: true,
            items: {
                select: { productId: true, quantity: true, preorder: true },
                orderBy: { productId: "asc" },
            },
        },
    });
    // Исторический заказ без отметки списания не может увеличить склад при отмене.
    if (!debit && !order.stockApplied) return;
    if ((debit && order.stockApplied) || !order.items.length) throw new InventoryConflict();
    const counts = new Map<string, number>();
    for (const line of order.items) {
        if (!Number.isSafeInteger(line.quantity) || line.quantity < 1)
            throw new InventoryConflict();
        if (line.preorder) {
            if (
                debit &&
                !(await tx.product.count({ where: { id: line.productId, preorder: true } }))
            )
                throw new InventoryConflict();
            continue;
        }
        const total = (counts.get(line.productId) ?? 0) + line.quantity;
        if (total > 2147483647) throw new InventoryConflict();
        counts.set(line.productId, total);
    }
    for (const [productId, quantity] of counts) {
        const result = await tx.product.updateMany({
            where: {
                id: productId,
                stock: debit ? { gte: quantity } : { gte: 0, lte: 2147483647 - quantity },
            },
            data: { stock: debit ? { decrement: quantity } : { increment: quantity } },
        });
        if (result.count !== 1) throw new InventoryConflict();
    }
    await tx.order.update({ where: { id }, data: { stockApplied: debit && counts.size > 0 } });
}

export async function transition(
    db: PrismaClient,
    hash: string | null,
    form: FormData,
): Promise<Result> {
    if (
        !hash ||
        !(form instanceof FormData) ||
        form.get("sessionTag") !== sessionTag(hash, "staff")
    )
        return "denied";
    const entity = form.get("entity"),
        id = form.get("id"),
        previous = form.get("previous"),
        next = form.get("next");
    if (
        (entity !== "order" && entity !== "request") ||
        typeof id !== "string" ||
        typeof previous !== "string" ||
        typeof next !== "string" ||
        !nextStatuses(entity, previous).includes(next) ||
        (entity === "order"
            ? !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647
            : !/^[a-z0-9_-]{1,64}$/i.test(id))
    )
        return "denied";
    const requestId = randomUUID();
    return withSqliteBusyRetry(() =>
        db.$transaction(async (tx): Promise<Result> => {
            const current = await accountIdentity(tx, hash);
            if (!current?.role) return "denied";
            const update =
                entity === "order"
                    ? await tx.order.updateMany({
                          where: { id: Number(id), status: previous },
                          data: { status: next },
                      })
                    : await tx.callbackRequest.updateMany({
                          where: { id, status: previous },
                          data: { status: next },
                      });
            if (!update.count) return "stale";
            if (entity === "order") await adjustInventory(tx, Number(id), previous, next);
            await tx.staffEvent.create({
                data: {
                    actorId: current.customerId,
                    role: current.role,
                    requestId,
                    action: entity + ".status",
                    entity,
                    entityId: id,
                    previous,
                    next,
                },
            });
            return "ok";
        }),
    ).catch((error: unknown) => {
        if (error instanceof InventoryConflict) return "stock" as const;
        throw error;
    });
}

const paging = <T>(rows: T[]) => ({ rows: rows.slice(0, pageSize), more: rows.length > pageSize });

export async function staffQueue(
    db: PrismaClient,
    hash: string | null,
    search: Search,
    now = new Date(),
) {
    if (!hash) return null;
    return db.$transaction(async (tx) => {
        const current = await accountIdentity(tx, hash);
        if (!current?.role) return null;
        const f = filters(search, now);
        if (!f) return { tab: "invalid" as const };
        if (f.personal && current.role !== "owner") return null;
        const base = { role: current.role, tag: sessionTag(hash, "staff"), filters: f };
        const limit = { take: pageSize + 1, skip: f.skip };
        const where = { createdAt: f.createdAt, ...(f.status ? { status: f.status } : {}) };
        if (f.tab === "orders") {
            const rows = await tx.order.findMany({
                ...limit,
                where: { ...where, ...(f.id ? { id: Number(f.id) } : {}) },
                orderBy: { id: "desc" },
                select: {
                    id: true,
                    createdAt: true,
                    name: true,
                    phone: true,
                    status: true,
                    total: true,
                    delivery: true,
                    payment: true,
                    address: true,
                    comment: true,
                    notes: {
                        take: 10,
                        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                        select: { id: true, content: true, createdAt: true },
                    },
                    items: {
                        select: {
                            id: true,
                            name: true,
                            quantity: true,
                            size: true,
                            price: true,
                            preorder: true,
                        },
                    },
                },
            });
            return { ...base, tab: f.tab, ...paging(rows) };
        }
        if (f.tab === "requests") {
            const rows = await tx.callbackRequest.findMany({
                ...limit,
                where: { ...where, ...(f.id ? { id: f.id } : {}) },
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    company: true,
                    email: true,
                    city: true,
                    status: true,
                    createdAt: true,
                    source: true,
                    message: true,
                },
            });
            return { ...base, tab: f.tab, ...paging(rows) };
        }
        if (f.tab === "products") {
            const rows = await tx.product.findMany({
                ...limit,
                where: {
                    createdAt: f.createdAt,
                    ...(f.id ? { OR: [{ slug: f.id }, { id: f.id }] } : {}),
                },
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                select: productFields,
            });
            const categories = await tx.category.findMany({
                orderBy: [{ name: "asc" }, { id: "asc" }],
                select: { id: true, name: true },
            });
            return { ...base, tab: f.tab, ...paging(rows.map(toEditableProduct)), categories };
        }
        const match = {
            createdAt: f.createdAt,
            ...(f.actor ? { actorId: f.actor } : {}),
            ...(f.actorRole ? { role: f.actorRole } : {}),
            ...(f.entity ? { entity: f.entity } : {}),
            ...(f.action ? { action: f.action } : {}),
        };
        if (f.tab === "activity") {
            const rows = await tx.staffEvent.groupBy({
                by: ["actorId", "role", "action"],
                where: match,
                _count: { _all: true },
                orderBy: [{ actorId: "asc" }, { role: "asc" }, { action: "asc" }],
                ...limit,
            });
            return { ...base, tab: f.tab, ...paging(rows) };
        }
        const rows = await tx.staffEvent.findMany({
            ...limit,
            where: match,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            select: {
                id: true,
                actorId: true,
                role: true,
                entity: true,
                entityId: true,
                previous: true,
                next: true,
                createdAt: true,
                requestId: true,
                action: true,
            },
        });
        return { ...base, tab: "events" as const, ...paging(rows) };
    });
}
