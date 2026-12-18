"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { acceptedVersion } from "@/shared/api/legal";
import { prisma } from "@/shared/api/prisma";
import { normalizeEmail } from "./config";
import { BROWSER_COOKIE, SESSION_COOKIE, cookieOptions, trustedRequest } from "./identity";
import { deliverLoginMail } from "./mail";
import {
    createSecret,
    isSecret,
    issueLink,
    redeemLink,
    saveName,
    revokeSession,
    LINK_LIFETIME,
    SESSION_LIFETIME,
} from "./session";

export type MailState = "idle" | "sent" | "invalid" | "consent" | "unavailable";
export type NameState = "idle" | "saved" | "invalid" | "unavailable";

export async function requestLogin(_previous: MailState, form: FormData): Promise<MailState> {
    const config = await trustedRequest();
    if (!config) return "unavailable";
    if (!(form instanceof FormData)) return "invalid";
    const email = normalizeEmail(form.get("email"));
    if (!email) return "invalid";
    if (config.transport === "yandex" && !acceptedVersion(form)) return "consent";
    const jar = await cookies();
    const existing = jar.get(BROWSER_COOKIE)?.value;
    const browser = isSecret(existing) ? existing : createSecret();
    try {
        await issueLink(prisma, email, browser, (token) => deliverLoginMail(config, email, token));
    } catch {
        return "unavailable";
    }
    jar.set(BROWSER_COOKIE, browser, cookieOptions(LINK_LIFETIME));
    return "sent";
}

export async function confirmLogin(form: FormData) {
    if (!(await trustedRequest()) || !(form instanceof FormData)) return "invalid";
    const token = form.get("token");
    if (!isSecret(token)) return "invalid";
    const jar = await cookies();
    let session: string | null;
    try {
        session = await redeemLink(
            prisma,
            token,
            jar.get(BROWSER_COOKIE)?.value,
            jar.get(SESSION_COOKIE)?.value,
        );
    } catch {
        return "unavailable";
    }
    if (!session) return "invalid";
    jar.set(BROWSER_COOKIE, "", cookieOptions(0));
    jar.set(SESSION_COOKIE, session, cookieOptions(SESSION_LIFETIME));
    redirect("/account");
}

export async function updateName(_previous: NameState, form: FormData): Promise<NameState> {
    if (!(await trustedRequest())) return "unavailable";
    if (!(form instanceof FormData)) return "invalid";
    const raw = form.get("name");
    if (typeof raw !== "string" || raw.length > 80 || /[\p{Cc}\p{Cf}]/u.test(raw)) return "invalid";
    const session = (await cookies()).get(SESSION_COOKIE)?.value;
    try {
        if (await saveName(prisma, session, raw.trim())) return "saved";
    } catch {
        return "unavailable";
    }
    redirect("/login");
}

export async function logout() {
    if (!(await trustedRequest())) return "unavailable";
    const jar = await cookies();
    try {
        await revokeSession(prisma, jar.get(SESSION_COOKIE)?.value);
    } catch {
        return "unavailable";
    }
    jar.set(SESSION_COOKIE, "", cookieOptions(0));
    jar.set(BROWSER_COOKIE, "", cookieOptions(0));
    redirect("/login");
}
