import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { accountIdentity, sessionTag } from "@/shared/api/verifiedAccount";
import { acceptedVersion } from "@/shared/api/legal";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";

const perPage = 10;
export async function customerWorkspace(db: PrismaClient, hash: string | null, offset = 1) {
    const page = Number.isSafeInteger(offset) && offset > 0 && offset <= 10000 ? offset : 1;
    return db.$transaction(async (tx) => {
        const current = await accountIdentity(tx, hash);
        if (!current) return null;
        const where = { customerId: current.customerId };
        const addresses = await tx.customerAddress.findMany({
            where,
            orderBy: { createdAt: "desc" },
            take: 10,
            select: { id: true, address: true },
        });
        const orders = await tx.order.findMany({
            where,
            orderBy: { id: "desc" },
            skip: (page - 1) * perPage,
            take: perPage + 1,
            select: {
                id: true,
                status: true,
                createdAt: true,
                total: true,
                delivery: true,
                payment: true,
                address: true,
                items: {
                    select: {
                        id: true,
                        name: true,
                        quantity: true,
                        price: true,
                        size: true,
                        preorder: true,
                    },
                },
            },
        });
        return {
            page,
            tag: sessionTag(hash, "account"),
            staff: !!current.role,
            addresses,
            orders: orders.slice(0, perPage),
            more: orders.length > perPage,
        };
    });
}

export type AddressResult =
    "idle" | "saved" | "deleted" | "invalid" | "consent" | "denied" | "limit" | "unavailable";
export async function changeAddress(
    db: PrismaClient,
    hash: string | null,
    form: FormData,
): Promise<AddressResult> {
    if (
        !hash ||
        !(form instanceof FormData) ||
        form.get("sessionTag") !== sessionTag(hash, "account")
    )
        return "denied";
    return withSqliteBusyRetry(() =>
        db.$transaction(async (tx): Promise<AddressResult> => {
            const current = await accountIdentity(tx, hash);
            if (!current) return "denied";
            const { customerId } = current;
            if (form.get("op") === "delete") {
                const id = form.get("addressId");
                if (typeof id !== "string" || !id || id.length > 64) return "invalid";
                const result = await tx.customerAddress.deleteMany({ where: { id, customerId } });
                return result.count === 1 ? "deleted" : "denied";
            }
            if (form.get("op") !== "save") return "invalid";
            const policyVersion = acceptedVersion(form);
            if (!policyVersion) return "consent";
            const raw = form.get("address");
            if (typeof raw !== "string" || raw.length > 240 || /[<>\p{Cc}\p{Cf}]/u.test(raw))
                return "invalid";
            const address = raw.trim().replace(/\s+/gu, " ");
            if (address.length < 5 || !/[\p{L}]/u.test(address)) return "invalid";
            const where = { customerId_address: { customerId, address } };
            if (await tx.customerAddress.findUnique({ where, select: { id: true } }))
                return "saved";
            if ((await tx.customerAddress.count({ where: { customerId } })) >= 10) return "limit";
            await tx.customerAddress.create({ data: { customerId, address, policyVersion } });
            return "saved";
        }),
    );
}
