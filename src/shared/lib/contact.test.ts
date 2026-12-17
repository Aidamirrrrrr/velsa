import { describe, expect, it } from "vitest";

import { normalizePhone, validateName, validatePhone } from "./contact";

describe("contact", () => {
    it.each([
        ["+7 (900) 123-45-67", "79001234567"],
        ["8 900 123 45 67", "79001234567"],
        ["9001234567", "79001234567"],
    ])("нормализует %s", (raw, expected) => {
        expect(normalizePhone(raw)).toBe(expected);
    });

    it("проверяет телефон", () => {
        expect(validatePhone("+7 900 123-45-67")).toBeUndefined();
        expect(validatePhone("123")).toMatch(/11 цифр/);
    });

    it("проверяет длину имени", () => {
        expect(validateName("  Анна ")).toBeUndefined();
        expect(validateName("А")).toMatch(/двух символов/);
        expect(validateName("А".repeat(61))).toMatch(/60 символов/);
    });
});
