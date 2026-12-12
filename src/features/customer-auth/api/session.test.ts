// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";
import { createSqliteAdapter } from "@/shared/api/sqliteAdapter";
import {
    createSecret,
    digest,
    getProfile,
    issueLink,
    redeemLink,
    revokeSession,
    saveName,
    LINK_LIFETIME,
    SESSION_LIFETIME,
    RESEND_DELAY,
} from "./session";

const email = "customer@example.test";
const now = new Date("2026-12-10T10:00:00Z");
const later = (ms: number) => new Date(now.getTime() + ms);

describe("Вход покупателя по ссылке в SQLite", () => {
    let directory: string;
    let db: PrismaClient;
    let browser: string;

    beforeEach(async () => {
        directory = mkdtempSync(join(tmpdir(), "velsa-auth-"));
        const url = "file:" + join(directory, "test.db");
        const adapter = await createSqliteAdapter({ url }).connect();
        try {
            await adapter.executeScript(
                readFileSync(
                    "prisma/migrations/20261212041500_customer_email_links/migration.sql",
                    "utf8",
                ),
            );
        } finally {
            await adapter.dispose();
        }
        db = new PrismaClient({ adapter: createSqliteAdapter({ url }) });
        browser = createSecret();
    });

    afterEach(async () => {
        await db.$disconnect();
        rmSync(directory, { recursive: true, force: true });
    });

    async function sendLink(address = email, time = now) {
        let link = "";
        await issueLink(
            db,
            address,
            browser,
            async (token) => {
                link = token;
            },
            time,
        );
        expect(link).toHaveLength(43);
        return link;
    }

    it("не создаёт пользователя по запросу письма и не хранит секреты открыто", async () => {
        const token = await sendLink();
        expect(await db.customer.count()).toBe(0);
        const link = await db.customerLoginLink.findFirstOrThrow();
        expect(link).toMatchObject({ tokenHash: digest(token), browserHash: digest(browser) });
        const session = await redeemLink(db, token, browser, undefined, now);
        if (!session) throw new Error("Сессия не создана");
        expect((await db.customerSession.findFirstOrThrow()).tokenHash).toBe(digest(session));
        expect(await getProfile(db, session, now)).toEqual({ email, name: null });
    });

    it("ссылка из другого браузера не открывает кабинет и не расходуется", async () => {
        const token = await sendLink();
        expect(await redeemLink(db, token, createSecret(), undefined, now)).toBeNull();
        expect(await redeemLink(db, token, undefined, undefined, now)).toBeNull();
        expect(await db.customer.count()).toBe(0);
        expect(await redeemLink(db, token, browser, undefined, now)).toBeTruthy();
    });

    it("только одно из двух одновременных подтверждений создаёт сессию", async () => {
        const token = await sendLink();
        const confirm = () => redeemLink(db, token, browser, undefined, now);
        expect((await Promise.all([confirm(), confirm()])).filter(Boolean)).toHaveLength(1);
        expect(await confirm()).toBeNull();
        expect(await db.customerSession.count()).toBe(1);
    });

    it("откатывает погашение ссылки вместе с неудачной записью сессии", async () => {
        const token = await sendLink();
        await db.$executeRaw`CREATE TRIGGER reject_session BEFORE INSERT ON customer_sessions
            BEGIN SELECT RAISE(ABORT, 'fixture failure'); END`;
        await expect(redeemLink(db, token, browser, undefined, now)).rejects.toThrow();
        expect(await db.customer.count()).toBe(0);
        expect(await db.customerLoginLink.count()).toBe(1);
    });

    it("ограничивает частоту запросов, заменяет предыдущую ссылку и исключает повтор", async () => {
        const first = await sendLink();
        const mail = vi.fn();
        await issueLink(db, email, browser, mail, later(RESEND_DELAY - 1));
        expect(mail).not.toHaveBeenCalled();
        const second = await sendLink(email, later(RESEND_DELAY));
        expect(await redeemLink(db, first, browser, undefined, later(RESEND_DELAY))).toBeNull();
        expect(await redeemLink(db, second, browser, undefined, later(RESEND_DELAY))).toBeTruthy();
        expect(await db.customerMailRequest.count()).toBe(2);
    });

    it("ограничивает запросы на адрес и весь магазин, освобождает квоту через час", async () => {
        const mail = vi.fn();
        for (let minute = 0; minute < 6; minute++) {
            await issueLink(db, email, browser, mail, later(minute * RESEND_DELAY));
        }
        expect(mail).toHaveBeenCalledTimes(5);
        await db.customerMailRequest.createMany({
            data: Array.from({ length: 95 }, (_, i) => ({
                addressHash: digest("customer-" + i),
                createdAt: now,
            })),
        });
        await issueLink(db, "other@example.test", browser, mail, later(6 * RESEND_DELAY));
        expect(mail).toHaveBeenCalledTimes(5);
        await issueLink(db, email, browser, mail, later(60 * RESEND_DELAY));
        expect(mail).toHaveBeenCalledTimes(6);
        expect(await db.customerLoginLink.count()).toBe(1);
    });

    it("отклоняет истёкшую ссылку и отзывает неотправленную", async () => {
        const token = await sendLink();
        expect(await redeemLink(db, token, browser, undefined, later(LINK_LIFETIME))).toBeNull();
        await expect(
            issueLink(
                db,
                email,
                browser,
                async () => {
                    throw new Error("transport");
                },
                later(LINK_LIFETIME),
            ),
        ).rejects.toThrow();
        expect(await db.customerLoginLink.count()).toBe(0);
        expect(await db.customerSession.count()).toBe(0);
    });

    it("ротирует сессию и меняет имя только владельцу; выход и истечение прекращают доступ", async () => {
        const first = await redeemLink(db, await sendLink(), browser, undefined, now);
        const second = await redeemLink(
            db,
            await sendLink(email, later(RESEND_DELAY)),
            browser,
            first,
            later(RESEND_DELAY),
        );
        expect(await db.customer.count()).toBe(1);
        expect(await getProfile(db, first, now)).toBeNull();
        const other = await redeemLink(
            db,
            await sendLink("other@example.test"),
            browser,
            undefined,
            now,
        );
        expect(await saveName(db, second, "Айдамир", later(RESEND_DELAY))).toBe(true);
        expect(await getProfile(db, other, now)).toEqual({
            email: "other@example.test",
            name: null,
        });
        expect(await getProfile(db, second, later(RESEND_DELAY))).toEqual({
            email,
            name: "Айдамир",
        });
        expect(await getProfile(db, other, later(SESSION_LIFETIME))).toBeNull();
        expect(await saveName(db, other, "Чужое имя", later(SESSION_LIFETIME))).toBe(false);
        await revokeSession(db, second);
        expect(await saveName(db, second, "Чужое имя", now)).toBe(false);
        expect(await getProfile(db, second, now)).toBeNull();
    });
});
