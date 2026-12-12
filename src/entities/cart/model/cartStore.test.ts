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

    it("ограничивает повторные добавления одной позиции, но не соседний размер", () => {
        const { addItem, setQuantity } = useCartStore.getState();
        const small = { ...product, size: "80×200" };
        const large = { ...product, size: "160×200" };

        addItem(small, 98);
        expect(addItem(small, 3)).toBe(1);
        expect(addItem(small)).toBe(0);
        expect(addItem(large)).toBe(1);
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([99, 1]);

        setQuantity(product.productId, 120, large.size);
        expect(useCartStore.getState().items[1].quantity).toBe(99);
    });

    it("учитывает все размеры и старую позицию только этого товара в общем остатке", () => {
        const { addItem } = useCartStore.getState();
        addItem(product, 2);
        addItem({ ...product, size: "80×200" }, 3);
        addItem({ ...product, productId: "other" }, 10);

        const large = { ...product, size: "160×200" };
        expect(addItem(large, 4, 6)).toBe(1);
        expect(addItem(large, 1, 6)).toBe(0);
        expect(addItem({ ...product, size: "180×200" }, 1, 4)).toBe(0);
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([2, 3, 10, 1]);
    });

    it("не создаёт нулевую строку и ограничивает первое добавление", () => {
        const { addItem } = useCartStore.getState();
        expect(addItem(product, 1, 0)).toBe(0);
        expect(addItem(product, 0)).toBe(0);
        expect(addItem(product, 1.5)).toBe(0);
        expect(useCartStore.getState().items).toHaveLength(0);
        expect(addItem(product, 120)).toBe(99);
        expect(useCartStore.getState().items[0].quantity).toBe(99);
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

    it("различает размеры одного товара", () => {
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 1);
        useCartStore.getState().addItem({ ...product, size: "160×200", price: 46_700 }, 2);

        const items = useCartStore.getState().items;

        expect(items).toHaveLength(2);
        expect(items[0]).toMatchObject({ size: "80×200", quantity: 1 });
        expect(items[1]).toMatchObject({ size: "160×200", quantity: 2 });
    });

    it("увеличивает количество только выбранного размера", () => {
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 1);
        useCartStore.getState().addItem({ ...product, size: "160×200", price: 46_700 }, 1);
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 2);

        const items = useCartStore.getState().items;

        expect(items).toHaveLength(2);
        expect(items.find((item) => item.size === "80×200")?.quantity).toBe(3);
    });

    it("меняет количество и удаляет выбранный размер", () => {
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 1);
        useCartStore.getState().addItem({ ...product, size: "160×200", price: 46_700 }, 1);

        useCartStore.getState().setQuantity(product.productId, 0, "80×200");

        expect(useCartStore.getState().items).toHaveLength(1);
        expect(useCartStore.getState().items[0].size).toBe("160×200");
    });

    it("без размера удаляет все размеры товара", () => {
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 1);
        useCartStore.getState().addItem({ ...product, size: "160×200", price: 46_700 }, 1);

        useCartStore.getState().removeItem(product.productId);

        expect(useCartStore.getState().items).toHaveLength(0);
    });

    it("сохраняет совместимость со старыми позициями без размера", () => {
        useCartStore.getState().addItem(product, 1);
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 1);

        expect(useCartStore.getState().items).toHaveLength(2);
        expect(useCartStore.getState().items[0].size).toBeUndefined();
    });

    it("null удаляет только позицию без размера", () => {
        useCartStore.getState().addItem(product, 1);
        useCartStore.getState().addItem({ ...product, size: "80×200" }, 1);

        useCartStore.getState().removeItem(product.productId, null);

        expect(useCartStore.getState().items).toHaveLength(1);
        expect(useCartStore.getState().items[0].size).toBe("80×200");
    });

    it("хранит изображение позиции", () => {
        useCartStore.getState().addItem(
            {
                ...product,
                imageUrl: "/images/catalog/mattress.jpg",
                imageAlt: "Матрас Вельса",
            },
            1,
        );

        expect(useCartStore.getState().items[0]).toMatchObject({
            imageUrl: "/images/catalog/mattress.jpg",
            imageAlt: "Матрас Вельса",
        });
    });
});
