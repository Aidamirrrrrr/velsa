import "server-only";
import { cookies } from "next/headers";

import { prisma } from "@/shared/api/prisma";
import { authConfig } from "./config";
import { SESSION_COOKIE } from "@/shared/api/customerSession";
import { getProfile } from "./session";

const production = process.env.NODE_ENV === "production";
export { BROWSER_COOKIE, SESSION_COOKIE, trustedRequest } from "@/shared/api/customerSession";

export function cookieOptions(lifetime: number) {
    return {
        httpOnly: true,
        secure: production,
        sameSite: "lax" as const,
        path: "/",
        maxAge: lifetime / 1000,
    };
}

export async function currentCustomer() {
    if (!authConfig()) return null;
    const jar = await cookies();
    return getProfile(prisma, jar.get(SESSION_COOKIE)?.value);
}
