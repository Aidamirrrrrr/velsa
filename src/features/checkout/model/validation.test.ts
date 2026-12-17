import { describe, expect, it } from "vitest";

import { isValidIdempotencyKey, parseCheckoutItems, validateCheckoutContact } from "./validation";

describe("validateCheckoutContact", () => {
    const valid = { name: "Анна", phone: "+7 900 123-45-67", comment: "", consent: true };

    it("принимает корректные данные", () => {
        expect(validateCheckoutContact(valid)).toEqual({});
    });

    it("требует имя, телефон и согласие, ограничивает комментарий", () => {
        expect(
            validateCheckoutContact({
                name: "",
                phone: "1",
                comment: "к".repeat(1001),
                consent: false,
            }),
        ).toEqual({
            name: expect.any(String),
            phone: expect.any(String),
            comment: expect.any(String),
            consent: expect.any(String),
        });
    });
});

describe("parseCheckoutItems", () => {
    it("разбирает позиции без цен и названий", () => {
        const raw = JSON.stringify([
            { productId: "p1", size: "160x200", quantity: 2, price: 1, name: "подмена" },
            { productId: "p2", quantity: 1 },
        ]);

        expect(parseCheckoutItems(raw)).toEqual([
            { productId: "p1", size: "160x200", quantity: 2 },
            { productId: "p2", size: undefined, quantity: 1 },
        ]);
    });

    it.each([
        ["пустую строку", ""],
        ["не JSON", "{"],
        ["пустой массив", "[]"],
        ["нулевое количество", JSON.stringify([{ productId: "p", quantity: 0 }])],
        ["дробное количество", JSON.stringify([{ productId: "p", quantity: 1.5 }])],
        ["количество сверх лимита", JSON.stringify([{ productId: "p", quantity: 100 }])],
        ["без товара", JSON.stringify([{ quantity: 1 }])],
        [
            "дубль позиции",
            JSON.stringify([
                { productId: "p", quantity: 1 },
                { productId: "p", quantity: 2 },
            ]),
        ],
        [
            "слишком много позиций",
            JSON.stringify(
                Array.from({ length: 51 }, (_, i) => ({ productId: `p${i}`, quantity: 1 })),
            ),
        ],
    ])("отклоняет %s", (_name, raw) => {
        expect(parseCheckoutItems(raw)).toBeNull();
    });
});

describe("isValidIdempotencyKey", () => {
    it("принимает UUID и отклоняет произвольные строки", () => {
        expect(isValidIdempotencyKey("3b241101-e2bb-4255-8caf-4136c566a962")).toBe(true);
        expect(isValidIdempotencyKey("abc")).toBe(false);
        expect(isValidIdempotencyKey(null)).toBe(false);
    });
});
