import { describe, expect, it } from "vitest";

import { normalizePhone, validateCallback } from "./validation";

describe("normalizePhone", () => {
    it("приводит номер с восьмёркой к формату 7XXXXXXXXXX", () => {
        expect(normalizePhone("8 (900) 123-45-67")).toBe("79001234567");
    });

    it("добавляет код страны к десятизначному номеру", () => {
        expect(normalizePhone("900 123-45-67")).toBe("79001234567");
    });

    it("оставляет только цифры для неполного номера", () => {
        expect(normalizePhone("+7 900 12")).toBe("790012");
    });
});

describe("validateCallback", () => {
    it("принимает корректную заявку", () => {
        expect(
            validateCallback({ name: "Анна", phone: "+7 900 123-45-67", consent: true }),
        ).toEqual({});
    });

    it("допускает пустой город", () => {
        expect(
            validateCallback({
                name: "Анна",
                phone: "+7 900 123-45-67",
                city: "  ",
                consent: true,
            }),
        ).toEqual({});
    });

    it("принимает корректный город", () => {
        expect(
            validateCallback({
                name: "Анна",
                phone: "+7 900 123-45-67",
                city: "Москва",
                consent: true,
            }),
        ).toEqual({});
    });

    it("требует город не короче двух символов", () => {
        const errors = validateCallback({
            name: "Анна",
            phone: "+7 900 123-45-67",
            city: "М",
            consent: true,
        });

        expect(errors.city).toBe("Укажите город: от 2 до 60 символов.");
    });

    it("ограничивает длину города", () => {
        const errors = validateCallback({
            name: "Анна",
            phone: "+7 900 123-45-67",
            city: "М".repeat(61),
            consent: true,
        });

        expect(errors.city).toBe("Город слишком длинный: не больше 60 символов.");
    });

    it("требует имя не короче двух символов", () => {
        expect(validateCallback({ name: " А ", phone: "+7 900 123-45-67", consent: true })).toEqual(
            { name: "Укажите имя: не меньше двух символов." },
        );
    });

    it("ограничивает длину имени", () => {
        const errors = validateCallback({
            name: "А".repeat(61),
            phone: "+7 900 123-45-67",
            consent: true,
        });

        expect(errors.name).toBe("Имя слишком длинное: не больше 60 символов.");
    });

    it("отклоняет номер не из 11 цифр", () => {
        const errors = validateCallback({ name: "Анна", phone: "12345", consent: true });

        expect(errors.phone).toBe("Укажите российский номер телефона из 11 цифр.");
    });

    it("требует согласие на обработку данных", () => {
        const errors = validateCallback({
            name: "Анна",
            phone: "+7 900 123-45-67",
            consent: false,
        });

        expect(errors.consent).toBe("Без согласия на обработку данных мы не сможем перезвонить.");
    });

    it("требует компанию и email только для B2B-заявок", () => {
        const errors = validateCallback({
            name: "Анна",
            phone: "+7 900 123-45-67",
            consent: true,
            source: "partners",
        });

        expect(errors.company).toBeDefined();
        expect(errors.email).toBeDefined();
        expect(
            validateCallback({
                name: "Анна",
                phone: "+7 900 123-45-67",
                consent: true,
            }),
        ).toEqual({});
    });

    it("отклоняет некорректный email B2B-заявки", () => {
        const errors = validateCallback({
            name: "Анна",
            phone: "+7 900 123-45-67",
            consent: true,
            source: "designers",
            company: "Студия",
            email: "not-an-email",
        });

        expect(errors.email).toBeDefined();
    });
});
