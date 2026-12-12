import "server-only";
import { legalDocument } from "@/shared/api/legal";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { activeSession } from "@/shared/api/customerSession";
import { sessionTag } from "@/shared/api/verifiedAccount";
import type { CheckoutOptions } from "../model/options";

function choices(value: unknown): value is string[] {
    return (
        Array.isArray(value) &&
        value.length <= 10 &&
        new Set(value).size === value.length &&
        value.every(
            (v) =>
                typeof v === "string" &&
                v === v.trim() &&
                v.length > 0 &&
                v.length <= 80 &&
                !/[<>\p{Cc}]/u.test(v),
        )
    );
}

/** Пожелания для связи с консультантом, не расчёт доставки и не платёж. */
export function configuredMethods(
    raw = process.env.VELSA_CHECKOUT_OPTIONS,
): Pick<CheckoutOptions, "delivery" | "payment"> {
    if (raw && raw.length < 8000)
        try {
            const data = JSON.parse(raw);
            if (data?.approved === true && choices(data.delivery) && choices(data.payment))
                return { delivery: data.delivery, payment: data.payment };
        } catch {
            /* Без согласованных вариантов — только обратная связь. */
        }
    return { delivery: [], payment: [] };
}

export async function checkoutOptions(
    db: PrismaClient,
    hash: string | null,
): Promise<CheckoutOptions> {
    const methods = {
        ...configuredMethods(),
        offerVersion: legalDocument("offer")?.version ?? null,
    };
    if (hash) {
        const current = await db.customerSession.findFirst({
            where: { tokenHash: hash, expiresAt: { gt: new Date() } },
            select: {
                customer: {
                    select: {
                        addresses: {
                            orderBy: { createdAt: "desc" },
                            take: 10,
                            select: { id: true, address: true },
                        },
                    },
                },
            },
        });
        if (current)
            return {
                ...methods,
                sessionTag: sessionTag(hash, "checkout"),
                addresses: current.customer.addresses,
            };
    }
    return { ...methods, sessionTag: "", addresses: [] };
}

export async function orderPreferences(
    tx: Prisma.TransactionClient,
    hash: string | null,
    form: FormData,
) {
    const options = configuredMethods();
    const delivery = form.get("delivery") ?? "";
    const payment = form.get("payment") ?? "";
    const addressId = form.get("addressId") ?? "";
    const tag = form.get("sessionTag") ?? "";
    if (
        typeof delivery !== "string" ||
        (delivery && !options.delivery.includes(delivery)) ||
        typeof payment !== "string" ||
        (payment && !options.payment.includes(payment)) ||
        typeof addressId !== "string" ||
        addressId.length > 64
    )
        return null;
    const session = await activeSession(tx, hash);
    if (tag !== sessionTag(session ? hash : null, "checkout")) return null;
    const row =
        addressId && session
            ? await tx.customerAddress.findFirst({
                  where: { id: addressId, customerId: session.customerId },
                  select: { address: true },
              })
            : null;
    if (addressId && !row) return null;
    return {
        customerId: session?.customerId ?? null,
        delivery: delivery || null,
        payment: payment || null,
        address: row?.address ?? null,
    };
}
