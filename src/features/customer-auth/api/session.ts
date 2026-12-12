import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";

const MINUTE = 60_000;
export const LINK_LIFETIME = 10 * MINUTE;
export const SESSION_LIFETIME = 7 * 24 * 60 * MINUTE;
export const RESEND_DELAY = MINUTE;

export function createSecret() {
    return randomBytes(32).toString("base64url");
}

export function isSecret(value: unknown): value is string {
    return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function digest(value: string) {
    return createHash("sha256").update(value).digest("hex");
}

/** Ограничение для всех процессов магазина работает в одной транзакции с выдачей ссылки. */
export async function issueLink(
    db: PrismaClient,
    email: string,
    browser: string,
    send: (token: string) => Promise<void>,
    now = new Date(),
) {
    const addressHash = digest(email);
    const token = createSecret();
    const tokenHash = digest(token);
    const browserHash = digest(browser);
    const expiresAt = new Date(now.getTime() + LINK_LIFETIME);
    const reserved = await withSqliteBusyRetry(() =>
        db.$transaction(async (tx) => {
            await tx.customerMailRequest.deleteMany({
                where: { createdAt: { lte: new Date(now.getTime() - 60 * MINUTE) } },
            });
            await tx.customerLoginLink.deleteMany({ where: { expiresAt: { lte: now } } });
            await tx.customerSession.deleteMany({ where: { expiresAt: { lte: now } } });
            const recent = await tx.customerMailRequest.findMany({
                where: { addressHash },
                select: { createdAt: true },
                orderBy: { createdAt: "desc" },
                take: 5,
            });
            if (
                recent.length >= 5 ||
                (recent[0] && now.getTime() - recent[0].createdAt.getTime() < RESEND_DELAY)
            )
                return false;
            if ((await tx.customerMailRequest.count()) >= 100) return false;
            await tx.customerMailRequest.create({ data: { addressHash, createdAt: now } });
            await tx.customerLoginLink.upsert({
                where: { email_browserHash: { email, browserHash } },
                create: { tokenHash, email, browserHash, expiresAt },
                update: { tokenHash, expiresAt },
            });
            return true;
        }),
    );
    if (!reserved) return;
    try {
        // Отправка не должна повторяться при временной блокировке SQLite.
        await send(token);
    } catch {
        await withSqliteBusyRetry(() => db.customerLoginLink.deleteMany({ where: { tokenHash } }));
        throw new Error("Не удалось отправить письмо для входа");
    }
}

type Secret = string | null | undefined;

/** Погашение, создание профиля и ротация сессии либо применяются вместе, либо откатываются. */
export async function redeemLink(
    db: PrismaClient,
    token: unknown,
    browser: Secret,
    previous: Secret,
    now = new Date(),
) {
    if (!isSecret(token) || !isSecret(browser)) return null;
    const secret = createSecret();
    try {
        return await withSqliteBusyRetry(() =>
            db.$transaction(async (tx) => {
                const { email } = await tx.customerLoginLink.delete({
                    where: {
                        tokenHash: digest(token),
                        browserHash: digest(browser),
                        expiresAt: { gt: now },
                    },
                    select: { email: true },
                });
                const customer = await tx.customer.upsert({
                    where: { email },
                    create: { email },
                    update: {},
                    select: { id: true },
                });
                if (isSecret(previous)) {
                    await tx.customerSession.deleteMany({ where: { tokenHash: digest(previous) } });
                }
                await tx.customerSession.create({
                    data: {
                        tokenHash: digest(secret),
                        customerId: customer.id,
                        expiresAt: new Date(now.getTime() + SESSION_LIFETIME),
                    },
                });
                return secret;
            }),
        );
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")
            return null;
        throw error;
    }
}

export async function getProfile(db: PrismaClient, session: Secret, now = new Date()) {
    if (!isSecret(session)) return null;
    return db.customer.findFirst({
        where: { sessions: { some: { tokenHash: digest(session), expiresAt: { gt: now } } } },
        select: { email: true, name: true },
    });
}

export async function saveName(db: PrismaClient, session: Secret, name: string, now = new Date()) {
    if (!isSecret(session)) return false;
    const changed = await withSqliteBusyRetry(() =>
        db.customer.updateMany({
            where: { sessions: { some: { tokenHash: digest(session), expiresAt: { gt: now } } } },
            data: { name: name || null },
        }),
    );
    return changed.count === 1;
}

export async function revokeSession(db: PrismaClient, session: Secret) {
    if (isSecret(session))
        await withSqliteBusyRetry(() =>
            db.customerSession.deleteMany({ where: { tokenHash: digest(session) } }),
        );
}
