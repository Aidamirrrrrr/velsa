import { describe, expect, it } from "vitest";

import { formatPrice } from "./format";

describe("formatPrice", () => {
    it("форматирует рубли с пробелом между разрядами", () => {
        expect(formatPrice(32_538)).toMatch(/^32[\s\u00a0\u202f]538[\s\u00a0\u202f]₽$/);
    });

    it("не добавляет копейки", () => {
        expect(formatPrice(1000)).toMatch(/^1[\s\u00a0\u202f]000[\s\u00a0\u202f]₽$/);
    });
});
