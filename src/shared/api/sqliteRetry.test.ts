// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { isSqliteBusyError, withSqliteBusyRetry } from "./sqliteRetry";

function busyError(): Error & { code: string } {
    return Object.assign(new Error("Operation has timed out"), { code: "P1008" });
}

function createSleep() {
    const delays: number[] = [];
    const sleep = vi.fn(async (ms: number) => {
        delays.push(ms);
    });
    return { delays, sleep };
}

describe("isSqliteBusyError", () => {
    it.each([
        ["код Prisma P1008", { code: "P1008" }],
        ["код драйвера SQLITE_BUSY", { code: "SQLITE_BUSY" }],
        ["расширенный код SQLITE_BUSY_SNAPSHOT", { code: "SQLITE_BUSY_SNAPSHOT" }],
        ["код в цепочке cause", new Error("wrapper", { cause: { code: "SQLITE_BUSY" } })],
    ])("распознаёт %s", (_name, error) => {
        expect(isSqliteBusyError(error)).toBe(true);
    });

    it.each([
        ["нарушение уникальности P2002", { code: "P2002" }],
        ["другой код драйвера", { code: "SQLITE_CONSTRAINT_UNIQUE" }],
        ["ошибку без кода", new Error("boom")],
        ["строку", "SQLITE_BUSY"],
        ["null", null],
        ["undefined", undefined],
    ])("не считает занятостью %s", (_name, error) => {
        expect(isSqliteBusyError(error)).toBe(false);
    });

    it("не зацикливается на циклической цепочке cause", () => {
        const error: { code: string; cause?: unknown } = { code: "OTHER" };
        error.cause = error;

        expect(isSqliteBusyError(error)).toBe(false);
    });
});

describe("withSqliteBusyRetry", () => {
    it("возвращает результат первой успешной попытки без ожидания", async () => {
        const { sleep } = createSleep();
        const operation = vi.fn(async () => "ok");

        await expect(withSqliteBusyRetry(operation, { sleep })).resolves.toBe("ok");
        expect(operation).toHaveBeenCalledTimes(1);
        expect(sleep).not.toHaveBeenCalled();
    });

    it("повторяет операцию, пока база занята, с растущей задержкой", async () => {
        const { delays, sleep } = createSleep();
        const operation = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(busyError())
            .mockRejectedValueOnce(busyError())
            .mockRejectedValueOnce(busyError())
            .mockResolvedValue("ok");

        const result = await withSqliteBusyRetry(operation, {
            maxAttempts: 5,
            baseDelayMs: 50,
            maxDelayMs: 1000,
            random: () => 0.999,
            sleep,
        });

        expect(result).toBe("ok");
        expect(operation).toHaveBeenCalledTimes(4);
        expect(delays).toEqual([49, 99, 199]);
    });

    it("ограничивает задержку сверху и применяет случайный разброс", async () => {
        const { delays, sleep } = createSleep();
        const operation = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(busyError())
            .mockRejectedValueOnce(busyError())
            .mockRejectedValueOnce(busyError())
            .mockResolvedValue("ok");

        await withSqliteBusyRetry(operation, {
            maxAttempts: 4,
            baseDelayMs: 100,
            maxDelayMs: 150,
            random: () => 0.5,
            sleep,
        });

        expect(delays).toEqual([50, 75, 75]);
    });

    it("после исчерпания попыток пробрасывает последнюю ошибку", async () => {
        const { sleep } = createSleep();
        const lastError = busyError();
        const operation = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(busyError())
            .mockRejectedValueOnce(busyError())
            .mockRejectedValueOnce(lastError);

        await expect(withSqliteBusyRetry(operation, { maxAttempts: 3, sleep })).rejects.toBe(
            lastError,
        );
        expect(operation).toHaveBeenCalledTimes(3);
        expect(sleep).toHaveBeenCalledTimes(2);
    });

    it("не повторяет ошибки, не связанные с занятостью базы", async () => {
        const { sleep } = createSleep();
        const uniqueError = Object.assign(new Error("Unique constraint failed"), {
            code: "P2002",
        });
        const operation = vi.fn<() => Promise<string>>().mockRejectedValue(uniqueError);

        await expect(withSqliteBusyRetry(operation, { maxAttempts: 5, sleep })).rejects.toBe(
            uniqueError,
        );
        expect(operation).toHaveBeenCalledTimes(1);
        expect(sleep).not.toHaveBeenCalled();
    });

    it("по умолчанию делает не больше трёх попыток", async () => {
        const { sleep } = createSleep();
        const operation = vi.fn<() => Promise<string>>().mockRejectedValue(busyError());

        await expect(withSqliteBusyRetry(operation, { sleep })).rejects.toMatchObject({
            code: "P1008",
        });
        expect(operation).toHaveBeenCalledTimes(3);
    });

    it.each([
        [{ maxAttempts: 0 }],
        [{ maxAttempts: 1.5 }],
        [{ baseDelayMs: -1 }],
        [{ maxDelayMs: Number.NaN }],
    ])("отклоняет некорректные параметры %o", async (options) => {
        const operation = vi.fn(async () => "ok");

        await expect(withSqliteBusyRetry(operation, options)).rejects.toBeInstanceOf(RangeError);
        expect(operation).not.toHaveBeenCalled();
    });
});
