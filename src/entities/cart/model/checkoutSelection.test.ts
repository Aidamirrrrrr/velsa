import { describe, expect, it } from "vitest";
import { checkoutHref, checkoutSelection, remainingCart } from "./checkoutSelection";
const a = { productId: "a", size: "80×190", quantity: 2, name: "Первый", price: 50, slug: "first" };
const b = { ...a, size: "160×200" };
const link = checkoutHref([a, b], [a]);
const hash = new URL(link, "http://localhost").hash;
describe("Состав оформления", () => {
    it("передаёт только выбранный размер, не цену", () => {
        expect(link).not.toContain("price");
        expect(checkoutSelection([b, a], hash)).toEqual([a]);
        expect(checkoutHref([a], [a])).toBe("/checkout");
        expect(checkoutSelection([a, b], "")).toEqual([a, b]);
    });
    it("не оформляет всю корзину при потере выбранной позиции или ошибке", () => {
        expect(checkoutSelection([b], hash)).toBeNull();
        expect(checkoutSelection([{ ...a, quantity: 3 }, b], hash)).toBeNull();
        expect(checkoutSelection([a, b], "#selected=%")).toBeNull();
        expect(checkoutSelection([a, b], "#selected=[]")).toBeNull();
    });
    it("не удаляет другие размеры и добавленные за время отправки товары", () => {
        expect(remainingCart([{ ...a, quantity: 4 }, b], [a])).toEqual([a, b]);
        expect(remainingCart([a, b], [a])).toEqual([b]);
    });
});
