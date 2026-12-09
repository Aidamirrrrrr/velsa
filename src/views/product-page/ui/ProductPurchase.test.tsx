import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { useCartStore } from "@/entities/cart";

import { ProductPurchase } from "./ProductPurchase";

const sizes = [
    { value: "80×200", label: "80×200", price: 1000 },
    { value: "160×200", label: "160×200", price: 2000 },
];

describe("ProductPurchase", () => {
    beforeEach(() => {
        useCartStore.setState({ items: [] });
    });

    it("показывает цену первого размера и меняет её при выборе", async () => {
        const user = userEvent.setup();
        render(
            <ProductPurchase
                productId="product-1"
                slug="velsa-classic"
                name="Вельса Классик"
                price={1000}
                image={{ src: "/images/catalog/mattress.jpg", alt: "Матрас" }}
                sizes={sizes}
            />,
        );

        expect(screen.getAllByText(/1[\s\u00a0\u202f]000[\s\u00a0\u202f]₽/).length).toBeGreaterThan(
            0,
        );

        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");

        expect(screen.getAllByText(/2[\s\u00a0\u202f]000[\s\u00a0\u202f]₽/).length).toBeGreaterThan(
            0,
        );
    });

    it("добавляет выбранный размер и количество в корзину", async () => {
        const user = userEvent.setup();
        render(
            <ProductPurchase
                productId="product-1"
                slug="velsa-classic"
                name="Вельса Классик"
                price={1000}
                image={{ src: "/images/catalog/mattress.jpg", alt: "Матрас" }}
                sizes={sizes}
            />,
        );

        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");
        await user.clear(screen.getByLabelText("Количество"));
        await user.type(screen.getByLabelText("Количество"), "2");
        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);

        expect(useCartStore.getState().items).toEqual([
            expect.objectContaining({
                productId: "product-1",
                size: "160×200",
                price: 2000,
                quantity: 2,
            }),
        ]);
        expect(screen.getByRole("status")).toHaveTextContent("Товар добавлен в корзину");
    });

    it("не добавляет товар без размеров", () => {
        render(
            <ProductPurchase
                productId="product-1"
                slug="velsa-classic"
                name="Вельса Классик"
                price={1000}
                image={{ src: "/images/catalog/mattress.jpg", alt: "Матрас" }}
                sizes={[]}
            />,
        );

        expect(screen.getByRole("option", { name: "Нет размеров" })).toBeInTheDocument();
        for (const button of screen.getAllByRole("button", { name: "В корзину" })) {
            expect(button).toBeDisabled();
        }
    });

    it("показывает мобильную панель с ценой", () => {
        render(
            <ProductPurchase
                productId="product-1"
                slug="velsa-classic"
                name="Вельса Классик"
                price={1000}
                image={{ src: "/images/catalog/mattress.jpg", alt: "Матрас" }}
                sizes={sizes}
            />,
        );

        const sticky = screen.getByRole("region", { name: "Быстрая покупка" });
        expect(sticky).toHaveTextContent(/1[\s\u00a0\u202f]000[\s\u00a0\u202f]₽/);
    });
});
