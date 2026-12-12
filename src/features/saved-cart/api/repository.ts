import "server-only";
import { randomUUID } from "node:crypto";
import { parseCheckoutItems, type CartItem, type CheckoutItemInput } from "@/entities/cart";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { activeSession, digest } from "@/shared/api/customerSession";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";
import type { CartHeader, CartResult, CartCommand } from "../model/types";

const lifetime = 30 * 24 * 60 * 60 * 1000;
const binding = (tokenHash: string) => digest("cart:" + tokenHash);

function header(hash: string, row: { revision: string; expiresAt: Date } | null): CartHeader {
    return {
        tag: binding(hash),
        revision: row?.revision ?? null,
        expiresAt: row?.expiresAt.toISOString() ?? null,
    };
}

export async function savedStatus(
    db: PrismaClient,
    hash: string | null,
    now = new Date(),
): Promise<CartHeader | null> {
    if (!hash) return null;
    const owner = await db.customerSession.findFirst({
        where: { tokenHash: hash, expiresAt: { gt: now } },
        select: {
            customer: { select: { savedCart: { select: { revision: true, expiresAt: true } } } },
        },
    });
    if (!owner) return null;
    const row = owner.customer.savedCart;
    return header(hash, row && row.expiresAt > now ? row : null);
}

/** Сервер заново определяет цены, размеры и общий остаток. Предзаказ не резервирует товар. */
async function resolveCart(tx: Prisma.TransactionClient, lines: CheckoutItemInput[]) {
    const products = await tx.product.findMany({
        where: { id: { in: lines.map(({ productId }) => productId) } },
        select: {
            id: true,
            slug: true,
            name: true,
            stock: true,
            preorder: true,
            price: true,
            imageUrl: true,
            imageAlt: true,
            variants: { select: { size: true, price: true } },
        },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    let unavailable = 0,
        reduced = 0;
    const items: CartItem[] = [];
    for (const { productId, size, quantity } of lines) {
        const p = byId.get(productId);
        const variant = p?.variants.find((v) => v.size === size);
        if (
            !p ||
            (!variant && (size !== undefined || p.variants.length > 0)) ||
            (p.stock <= 0 && !p.preorder)
        ) {
            unavailable++;
            continue;
        }
        // После исчерпания положительного остатка та же строка не становится предзаказом.
        const count = p.stock > 0 ? Math.min(p.stock, quantity) : quantity;
        if (p.stock > 0) {
            p.stock -= count;
            p.preorder = false;
        }
        if (count < quantity) reduced++;
        items.push({
            productId,
            size,
            slug: p.slug,
            name: p.name,
            quantity: count,
            price: variant?.price ?? p.price,
            imageUrl: p.imageUrl,
            imageAlt: p.imageAlt,
        });
    }
    return { items, unavailable, reduced, fingerprint: digest(JSON.stringify(items)) };
}

/** Сессия, предыдущее состояние и запись проверяются атомарно. */
export async function executeCart(
    db: PrismaClient,
    hash: string | null,
    expected: CartHeader,
    cmd: CartCommand,
    clock = () => new Date(),
): Promise<CartResult> {
    if (!hash || !expected || binding(hash) !== expected.tag || !cmd || typeof cmd !== "object")
        return { status: "denied" };
    return withSqliteBusyRetry(() =>
        db.$transaction(async (tx): Promise<CartResult> => {
            const now = clock();
            const session = await activeSession(tx, hash, now);
            if (!session) return { status: "denied" };
            const customerId = session.customerId;
            if (cmd.op === "save")
                await tx.savedCart.deleteMany({ where: { expiresAt: { lte: now } } });
            const found = await tx.savedCart.findUnique({ where: { customerId } });
            if (found && found.expiresAt <= now) {
                await tx.savedCart.deleteMany({
                    where: { customerId, revision: found.revision, expiresAt: { lte: now } },
                });
                return { status: "stale" };
            }
            if ((found?.revision ?? null) !== expected.revision) return { status: "stale" };
            if (cmd.op === "save") {
                const lines = parseCheckoutItems(cmd.lines);
                if (!lines) return { status: "invalid" };
                const valid = await resolveCart(tx, lines);
                if (valid.unavailable || valid.reduced) return { status: "invalid" };
                const data = {
                    lines: JSON.stringify(lines),
                    revision: randomUUID(),
                    savedAt: now,
                    expiresAt: new Date(now.getTime() + lifetime),
                };
                if (found) {
                    const result = await tx.savedCart.updateMany({
                        where: { customerId, revision: found.revision },
                        data,
                    });
                    if (result.count !== 1) return { status: "stale" };
                } else await tx.savedCart.create({ data: { customerId, ...data } });
                return { status: "saved", header: header(hash, data) };
            }
            if (!found) return { status: "stale" };
            if (cmd.op === "delete") {
                const result = await tx.savedCart.deleteMany({
                    where: { customerId, revision: found.revision },
                });
                return result.count === 1
                    ? { status: "deleted", header: header(hash, null) }
                    : { status: "stale" };
            }
            if (cmd.op !== "restore" && cmd.op !== "preview") return { status: "invalid" };
            const lines = parseCheckoutItems(found.lines);
            if (!lines) return { status: "invalid" };
            const preview = await resolveCart(tx, lines);
            const confirmed =
                cmd.op === "restore" &&
                cmd.fingerprint === preview.fingerprint &&
                preview.items.length > 0;
            return {
                status: confirmed ? "restored" : "preview",
                header: header(hash, found),
                preview,
            };
        }),
    );
}
