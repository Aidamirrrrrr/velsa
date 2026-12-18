// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { storefrontDb } from "../../../../tests/support/storefrontDb";
import { configuredMethods, checkoutOptions, orderPreferences } from "./preferences";

describe("Условия и привязка оформления", () => {
    it("не включает несогласованные или повреждённые справочники", () => {
        for (const raw of [
            "",
            "null",
            '{"delivery":["пример"],"payment":[]}',
            '{"approved":true,"delivery":["<html>"],"payment":[]}',
            "{}",
        ]) {
            expect(configuredMethods(raw)).toEqual({ payment: [], delivery: [] });
        }
    });
    it("использует только адрес доступного аккаунта и согласованные варианты на момент записи", async () => {
        const { db, session, dispose } = await storefrontDb();
        vi.stubEnv(
            "VELSA_CHECKOUT_OPTIONS",
            JSON.stringify({
                approved: true,
                delivery: ["Тестовая доставка"],
                payment: ["Тестовая оплата"],
            }),
        );
        try {
            const a = await session("a", "first@example.test"),
                b = await session("b", "second@example.test");
            const addr = await db.customerAddress.create({
                data: {
                    customerId: a.customerId,
                    address: "Тестовый город, дом 1",
                    policyVersion: "demo",
                },
            });
            const first = await checkoutOptions(db, a.tokenHash),
                second = await checkoutOptions(db, b.tokenHash);
            expect(second.addresses).toHaveLength(0);
            expect(first.addresses).toEqual([{ id: addr.id, address: addr.address }]);
            const form = new FormData();
            form.set("sessionTag", first.sessionTag);
            form.set("delivery", "Тестовая доставка");
            form.set("payment", "Тестовая оплата");
            form.set("addressId", addr.id);
            expect(await orderPreferences(db, a.tokenHash, form)).toEqual({
                customerId: a.customerId,
                address: addr.address,
                delivery: "Тестовая доставка",
                payment: "Тестовая оплата",
            });
            expect(await orderPreferences(db, b.tokenHash, form)).toBeNull();
            form.set("sessionTag", second.sessionTag);
            expect(await orderPreferences(db, b.tokenHash, form)).toBeNull();
            form.set("sessionTag", first.sessionTag);
            vi.stubEnv("VELSA_CHECKOUT_OPTIONS", "");
            expect(await orderPreferences(db, a.tokenHash, form)).toBeNull();
        } finally {
            vi.unstubAllEnvs();
            await dispose();
        }
    });
});
