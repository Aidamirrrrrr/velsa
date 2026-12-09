import { beforeEach, describe, expect, it, vi } from "vitest";

import { initialCallbackState } from "../model/state";
import { requestCallback } from "./actions";

const { create, allowRequest } = vi.hoisted(() => ({
    create: vi.fn(),
    allowRequest: vi.fn(),
}));

vi.mock("next/headers", () => ({
    headers: async () => new Headers({ "x-forwarded-for": "203.0.113.10" }),
}));

vi.mock("@/shared/api/prisma", () => ({
    prisma: { callbackRequest: { create } },
}));

vi.mock("./rateLimit", () => ({
    allowCallbackRequest: allowRequest,
}));

function callbackForm(overrides: Record<string, string> = {}) {
    const data = new FormData();
    data.set("name", "Анна");
    data.set("phone", "+7 900 123-45-67");
    data.set("consent", "on");

    for (const [key, value] of Object.entries(overrides)) {
        data.set(key, value);
    }

    return data;
}

describe("requestCallback", () => {
    beforeEach(() => {
        create.mockReset();
        allowRequest.mockReset();
        create.mockResolvedValue({});
        allowRequest.mockReturnValue(true);
    });

    it("сохраняет заявку с главной с источником home", async () => {
        const result = await requestCallback(
            initialCallbackState,
            callbackForm({ source: "home" }),
        );

        expect(result.status).toBe("success");
        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({
                name: "Анна",
                phone: "79001234567",
                consent: true,
                source: "home",
            }),
        });
    });

    it("сохраняет заявку со страницы товара с источником product", async () => {
        await requestCallback(initialCallbackState, callbackForm({ source: "product" }));

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ source: "product" }),
        });
    });

    it("сохраняет город из заявки", async () => {
        await requestCallback(initialCallbackState, callbackForm({ city: " Москва " }));

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ city: "Москва" }),
        });
    });

    it("пишет null, если город не указан", async () => {
        await requestCallback(initialCallbackState, callbackForm());

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ city: null }),
        });
    });

    it("возвращает город в форме при ошибке", async () => {
        const result = await requestCallback(
            initialCallbackState,
            callbackForm({ city: "М", name: "А" }),
        );

        expect(result.status).toBe("error");
        expect(result.errors?.city).toBeDefined();
        expect(result.values?.city).toBe("М");
        expect(create).not.toHaveBeenCalled();
    });

    it("заменяет подменённый источник безопасным значением", async () => {
        await requestCallback(initialCallbackState, callbackForm({ source: "newsletter" }));

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ source: "catalog-category" }),
        });
    });

    it("использует источник каталога, если поле не передано", async () => {
        await requestCallback(initialCallbackState, callbackForm());

        expect(create).toHaveBeenCalledWith({
            data: expect.objectContaining({ source: "catalog-category" }),
        });
    });

    it("не сохраняет заявку с ошибками полей", async () => {
        const result = await requestCallback(
            initialCallbackState,
            callbackForm({ name: "А", phone: "123" }),
        );

        expect(result.status).toBe("error");
        expect(result.errors?.name).toBeDefined();
        expect(result.errors?.phone).toBeDefined();
        expect(create).not.toHaveBeenCalled();
    });

    it("сообщает о повторной заявке без новой записи", async () => {
        create.mockRejectedValue({ code: "P2002" });

        const result = await requestCallback(
            initialCallbackState,
            callbackForm({ source: "home" }),
        );

        expect(result.status).toBe("success");
        expect(result.message).toContain("уже принята");
    });

    it("отклоняет заявку при превышении лимита", async () => {
        allowRequest.mockReturnValue(false);

        const result = await requestCallback(
            initialCallbackState,
            callbackForm({ source: "home" }),
        );

        expect(result.status).toBe("error");
        expect(result.message).toContain("Слишком много заявок");
        expect(create).not.toHaveBeenCalled();
    });
});
