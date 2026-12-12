import "server-only";
import { cookies, headers } from "next/headers";

import { prisma } from "@/shared/api/prisma";
import { acceptsOrigin, authConfig } from "./config";
import { getProfile } from "./session";

const production = process.env.NODE_ENV === "production";
const prefix = production ? "__Host-velsa-" : "velsa-";
export const BROWSER_COOKIE = prefix + "login";
export const SESSION_COOKIE = prefix + "session";

export function cookieOptions(lifetime: number) {
    return {
        httpOnly: true,
        secure: production,
        sameSite: "lax" as const,
        path: "/",
        maxAge: lifetime / 1000,
    };
}

export async function trustedRequest() {
    const config = authConfig();
    const incoming = await headers();
    return acceptsOrigin(config, incoming.get("origin")) ? config : null;
}

export async function currentCustomer() {
    if (!authConfig()) return null;
    const jar = await cookies();
    return getProfile(prisma, jar.get(SESSION_COOKIE)?.value);
}
