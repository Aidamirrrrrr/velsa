import { beforeEach, describe, expect, it } from "vitest";

import { selectCartCount, selectCartTotal, useCartStore } from "./cartStore";

const product = {
    productId: "product-1",
    slug: "virginia-premium",
    name: "Вирджиния Премиум",
    price: 32_538,
};

describe("cartStore", () => {
    beforeEach(() => {
        useCartStore.setState({ items: [] });
    });

    it("добавляет новый товар с количеством 1", () => {
        useCartStore.getState().addItem(product);

        expect(useCartStore.getState().items).toHaveLength(1);
        expect(useCartStore.getState().items[0]).toMatchObject({
            ...product,
            quantity: 1,
        });
    });

    it("увеличивает количество существующего товара", () => {
        useCartStore.getState().addItem(product);
        useCartStore.getState().addItem(product, 2);

        expect(useCartStore.getState().items).toHaveLength(1);
        expect(useCartStore.getState().items[0].quantity).toBe(3);
    });

    it("удаляет товар при количестве 0", () => {
        useCartStore.getState().addItem(product);
        useCartStore.getState().setQuantity(product.productId, 0);

        expect(useCartStore.getState().items).toHaveLength(0);
    });

    it("считает количество и сумму", () => {
        useCartStore.getState().addItem(product, 2);
        useCartStore.getState().addItem({ ...product, productId: "product-2", price: 10_000 }, 1);

        const state = useCartStore.getState();

        expect(selectCartCount(state)).toBe(3);
        expect(selectCartTotal(state)).toBe(75_076);
    });
});
