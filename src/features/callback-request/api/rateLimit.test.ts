import { afterEach, describe, expect, it } from "vitest";

import {
    allowCallbackRequest,
    RATE_LIMIT_MAX,
    RATE_LIMIT_WINDOW_MS,
    resetCallbackRateLimit,
} from "./rateLimit";

afterEach(() => {
    resetCallbackRateLimit();
});

describe("allowCallbackRequest", () => {
    it("пропускает заявки в пределах лимита", () => {
        for (let index = 0; index < RATE_LIMIT_MAX; index += 1) {
            expect(allowCallbackRequest("127.0.0.1", 1000)).toBe(true);
        }
    });

    it("блокирует заявку сверх лимита", () => {
        for (let index = 0; index < RATE_LIMIT_MAX; index += 1) {
            allowCallbackRequest("127.0.0.1", 1000);
        }

        expect(allowCallbackRequest("127.0.0.1", 1000)).toBe(false);
    });

    it("считает лимит отдельно для каждого адреса", () => {
        for (let index = 0; index < RATE_LIMIT_MAX; index += 1) {
            allowCallbackRequest("10.0.0.1", 1000);
        }

        expect(allowCallbackRequest("10.0.0.1", 1000)).toBe(false);
        expect(allowCallbackRequest("10.0.0.2", 1000)).toBe(true);
    });

    it("освобождает окно после истечения времени", () => {
        for (let index = 0; index < RATE_LIMIT_MAX; index += 1) {
            allowCallbackRequest("127.0.0.1", 1000);
        }

        expect(allowCallbackRequest("127.0.0.1", 1000 + RATE_LIMIT_WINDOW_MS)).toBe(true);
    });
});
