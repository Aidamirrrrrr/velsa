import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { acceptsOrigin, authConfig } from "./authConfig";
const production = process.env.NODE_ENV === "production";
const prefix = production ? "__Host-velsa-" : "velsa-";
export const BROWSER_COOKIE = prefix + "login";
export const SESSION_COOKIE = prefix + "session";

export async function trustedRequest() {
    const config = authConfig();
    const incoming = await headers();
    return acceptsOrigin(config, incoming.get("origin")) ? config : null;
}

export function digest(value: string) {
    return createHash("sha256").update(value).digest("hex");
}

export function isSecret(value: unknown): value is string {
    return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export async function sessionDigest(): Promise<string | null> {
    if (!authConfig()) return null;
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return isSecret(token) ? digest(token) : null;
}

export async function activeSession(
    tx: Prisma.TransactionClient,
    tokenHash: string | null,
    now = new Date(),
) {
    if (!tokenHash || !/^[a-f0-9]{64}$/.test(tokenHash)) return null;
    return tx.customerSession.findFirst({
        where: { tokenHash, expiresAt: { gt: now } },
        select: { customerId: true, customer: { select: { email: true } } },
    });
}
