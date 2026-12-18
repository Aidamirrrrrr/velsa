import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { normalizeEmail } from "./authConfig";
import { activeSession, digest } from "./customerSession";

/** Неприменим как cookie: привязка старой вкладки к одной сессии и области. */
export function sessionTag(hash: string | null, purpose: "account" | "checkout" | "staff") {
    return hash ? digest("velsa:" + purpose + ":" + hash) : "";
}

export type Role = "manager" | "owner";

/** Не выбираем роль по домену, полю формы или первому зарегистрированному покупателю. */
export function staffRole(email: string, raw = process.env.VELSA_STAFF_DIRECTORY): Role | null {
    if (!raw || raw.length > 20000) return null;
    try {
        const list: unknown = JSON.parse(raw);
        if (!Array.isArray(list) || list.length > 100) return null;
        const roles = new Map<string, Role>();
        for (const entry of list) {
            const name = normalizeEmail(entry?.email);
            if (!name || roles.has(name) || (entry.role !== "manager" && entry.role !== "owner"))
                return null;
            roles.set(name, entry.role);
        }
        return roles.get(email) ?? null;
    } catch {
        return null;
    }
}

export async function accountIdentity(tx: Prisma.TransactionClient, hash: string | null) {
    const session = await activeSession(tx, hash);
    if (!session) return null;
    return { customerId: session.customerId, role: staffRole(session.customer.email) };
}
