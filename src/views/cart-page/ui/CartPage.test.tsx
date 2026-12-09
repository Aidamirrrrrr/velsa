import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { useCartStore, type CartItem } from "@/entities/cart";
import type { ProductCardProduct } from "@/entities/product";

import { CartPage } from "./CartPage";

const mattress: CartItem = {
    productId: "product-1",
    slug: "velsa-classic",
    name: "Вельса Классик",
    price: 32_538,
    quantity: 1,
    size: "160×200",
    imageUrl: "/images/catalog/mattress.jpg",
    imageAlt: "Матрас Вельса Классик",
};

const pillow: CartItem = {
    productId: "product-2",
    slug: "velsa-pillow",
    name: "Подушка Вельса",
    price: 10_000,
    quantity: 2,
    imageUrl: "/images/catalog/pillow.jpg",
    imageAlt: "Подушка Вельса",
};

const recommended: ProductCardProduct[] = [
    {
        id: "product-3",
        href: "/product/comfort",
        name: "Матрас Комфорт",
        image: { src: "/images/catalog/comfort.jpg", alt: "Матрас Комфорт" },
        availability: "in_stock",
        characteristics: [],
        sizes: [{ value: "80×200", label: "80×200", price: 42_000 }],
    },
];

function renderCart(items: CartItem[], products = recommended) {
    useCartStore.setState({ items });
    return render(<CartPage recommended={products} />);
}

const pricePattern = (value: string) => new RegExp(value.replace(/ /g, "[\\s\\u00a0\\u202f]"));

describe("CartPage", () => {
    beforeEach(() => {
        useCartStore.setState({ items: [] });
    });

    it("показывает позиции, размер и итог по выбранным товарам", () => {
        renderCart([mattress, pillow]);

        expect(screen.getByRole("heading", { level: 1, name: "Корзина" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Вельса Классик/ })).toHaveAttribute(
            "href",
            "/product/velsa-classic",
        );
        expect(screen.getByText("Размер: 160×200")).toBeInTheDocument();
        expect(screen.getByText("Товаров, 3 шт.")).toBeInTheDocument();
        expect(screen.getAllByText(pricePattern("52 538 ₽")).length).toBeGreaterThan(0);
    });

    it("меняет количество и пересчитывает итог", async () => {
        const user = userEvent.setup();
        renderCart([mattress]);

        await user.click(screen.getByRole("button", { name: /Увеличить количество/ }));

        expect(useCartStore.getState().items[0].quantity).toBe(2);
        expect(screen.getAllByText(pricePattern("65 076 ₽")).length).toBeGreaterThan(0);
    });

    it("удаляет только выбранный размер", async () => {
        const user = userEvent.setup();
        renderCart([mattress, { ...mattress, size: "80×200", price: 20_000, quantity: 1 }]);

        await user.click(screen.getByRole("button", { name: /Удалить .*160×200/ }));

        expect(useCartStore.getState().items).toHaveLength(1);
        expect(useCartStore.getState().items[0].size).toBe("80×200");
    });

    it("снимает выбор с позиции и уменьшает итог", async () => {
        const user = userEvent.setup();
        renderCart([mattress, pillow]);

        await user.click(screen.getByRole("checkbox", { name: /Выбрать .*Подушка Вельса/ }));

        expect(screen.getByText("Товаров, 1 шт.")).toBeInTheDocument();
        expect(screen.getAllByText(pricePattern("32 538 ₽")).length).toBeGreaterThan(0);
    });

    it("переводит «Выбрать всё» в смешанное состояние при частичном выборе", async () => {
        const user = userEvent.setup();
        renderCart([mattress, pillow]);

        const selectAll = screen.getByRole("checkbox", { name: "Выбрать всё" });
        expect(selectAll).not.toBePartiallyChecked();

        await user.click(screen.getByRole("checkbox", { name: /Выбрать .*Подушка Вельса/ }));

        expect(selectAll).toBePartiallyChecked();
    });

    it("удаляет отмеченные позиции", async () => {
        const user = userEvent.setup();
        renderCart([mattress, pillow]);

        await user.click(screen.getByRole("checkbox", { name: /Выбрать .*Подушка Вельса/ }));
        await user.click(screen.getByRole("button", { name: "Удалить выбранные" }));

        expect(useCartStore.getState().items).toHaveLength(1);
        expect(useCartStore.getState().items[0].productId).toBe("product-2");
    });

    it("показывает пустое состояние без товаров", () => {
        renderCart([]);

        expect(screen.getByRole("heading", { name: "Ваша корзина пуста" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
        expect(screen.queryByRole("button", { name: "Удалить выбранные" })).not.toBeInTheDocument();
    });

    it("закрывает оформление, когда ничего не выбрано", async () => {
        const user = userEvent.setup();
        renderCart([mattress]);

        await user.click(screen.getByRole("checkbox", { name: "Выбрать всё" }));

        expect(screen.getByRole("button", { name: "Перейти к оформлению" })).toBeDisabled();
        expect(
            screen.getByText("Выберите хотя бы один товар, чтобы перейти к оформлению."),
        ).toBeInTheDocument();
    });

    it("добавляет рекомендуемый товар в корзину", async () => {
        const user = userEvent.setup();
        renderCart([]);

        const region = screen.getByRole("region", { name: "Рекомендуемые товары" });
        await user.click(within(region).getByRole("button", { name: "В корзину" }));

        expect(useCartStore.getState().items).toEqual([
            expect.objectContaining({
                productId: "product-3",
                size: "80×200",
                price: 42_000,
                imageUrl: "/images/catalog/comfort.jpg",
            }),
        ]);
    });
});
