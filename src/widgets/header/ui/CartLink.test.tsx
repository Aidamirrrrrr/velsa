import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useCartStore } from "@/entities/cart";

import { CartLink } from "./CartLink";

describe("Счётчик корзины", () => {
    beforeEach(() => {
        useCartStore.setState({ items: [] });
    });

    it("не показывает число при пустой корзине", () => {
        render(<CartLink />);

        expect(screen.getByRole("link", { name: "Корзина" })).toBeInTheDocument();
    });

    it("показывает количество товаров после гидратации", () => {
        useCartStore.setState({
            items: [
                {
                    productId: "mattress-1",
                    slug: "mattress-1",
                    name: "Матрас",
                    price: 10000,
                    quantity: 2,
                },
                {
                    productId: "pillow-1",
                    slug: "pillow-1",
                    name: "Подушка",
                    price: 2000,
                    quantity: 1,
                },
            ],
        });

        render(<CartLink />);

        const link = screen.getByRole("link", { name: "Корзина, товаров: 3" });
        expect(link).toHaveAttribute("href", "/cart");
        expect(link).toHaveTextContent("3");
    });

    it("ограничивает отображение значением 99+", () => {
        useCartStore.setState({
            items: [
                {
                    productId: "mattress-1",
                    slug: "mattress-1",
                    name: "Матрас",
                    price: 10000,
                    quantity: 120,
                },
            ],
        });

        render(<CartLink />);

        const link = screen.getByRole("link", { name: "Корзина, товаров: 120" });
        expect(link).toHaveTextContent("99+");
    });
});
