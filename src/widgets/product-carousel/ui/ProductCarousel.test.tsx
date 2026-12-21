import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { useCartStore } from "@/entities/cart";
import { useFavoritesStore } from "@/features/toggle-favorite";
import type { ProductCardProduct } from "@/entities/product";

import { ProductCarousel } from "./ProductCarousel";

const products: ProductCardProduct[] = Array.from({ length: 4 }, (_, index) => ({
    id: `product-${index + 1}`,
    href: `/product/mattress-${index + 1}`,
    name: `Матрас ${index + 1}`,
    image: { src: "/images/catalog/mattress.jpg", alt: `Матрас ${index + 1}` },
    availability: "in_stock",
    characteristics: [],
    sizes: [{ value: "160×200", label: "160×200", price: 42_000 }],
}));

function mockScroll(list: HTMLElement) {
    let scrollLeft = 0;
    Object.defineProperties(list, {
        clientWidth: { configurable: true, value: 320 },
        scrollWidth: { configurable: true, value: 960 },
        scrollLeft: {
            configurable: true,
            get: () => scrollLeft,
            set: (value: number) => {
                scrollLeft = value;
            },
        },
        scrollBy: {
            configurable: true,
            value: vi.fn(({ left }: ScrollToOptions) => {
                scrollLeft += left ?? 0;
            }),
        },
    });
}

describe("ProductCarousel", () => {
    it("подключает избранное и корзину главной и сохраняет обработчик рекомендаций", async () => {
        const user = userEvent.setup();
        useCartStore.setState({ items: [] });
        useFavoritesStore.setState({ productIds: [], hasHydrated: true });
        const { rerender } = render(
            <ProductCarousel title="Хиты" variant="home" products={[products[0]]} />,
        );
        await user.click(screen.getByRole("button", { name: "Добавить в избранное" }));
        expect(useFavoritesStore.getState().productIds).toContain(products[0].id);
        await user.click(screen.getByRole("button", { name: "В корзину" }));
        expect(useCartStore.getState().items[0]).toMatchObject({
            productId: products[0].id,
            size: "160×200",
            price: 42000,
        });
        const callback = vi.fn();
        rerender(
            <ProductCarousel
                title="Рекомендации"
                products={[products[0]]}
                onAddToCart={callback}
            />,
        );
        await user.click(screen.getByRole("button", { name: "В корзину" }));
        expect(callback).toHaveBeenCalledWith(products[0].id, "160×200");
        expect(useCartStore.getState().items[0].quantity).toBe(1);
    });
    it("показывает карточки в именованном разделе", () => {
        render(<ProductCarousel title="Рекомендуемые товары" products={products} />);

        const section = screen.getByRole("region", { name: "Рекомендуемые товары" });
        expect(within(section).getAllByRole("listitem")).toHaveLength(4);
        expect(within(section).getByRole("link", { name: "Матрас 1" })).toHaveAttribute(
            "href",
            "/product/mattress-1",
        );
    });

    it("ничего не рендерит без товаров", () => {
        const { container } = render(
            <ProductCarousel title="Рекомендуемые товары" products={[]} />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it("поддерживает главную без приоритетной загрузки первой карточки", () => {
        render(<ProductCarousel title="Хиты продаж" products={products} variant="home" />);

        const section = screen.getByRole("region", { name: "Хиты продаж" });
        expect(within(section).getByRole("link", { name: "Матрас 1" })).toBeVisible();
        expect(within(section).getByAltText("Матрас 1")).toHaveAttribute("loading", "lazy");
    });

    it("обновляет состояние кнопок при прокрутке", () => {
        render(<ProductCarousel title="Рекомендуемые товары" products={products} />);

        const section = screen.getByRole("region", { name: "Рекомендуемые товары" });
        const list = within(section).getByRole("list", { name: "Рекомендуемые товары" });
        const previous = within(section).getByRole("button", {
            name: "Прокрутить «Рекомендуемые товары» назад",
        });
        const next = within(section).getByRole("button", {
            name: "Прокрутить «Рекомендуемые товары» вперёд",
        });
        mockScroll(list);

        expect(previous).toHaveAttribute("aria-disabled", "true");
        expect(previous).toHaveAttribute("tabindex", "-1");
        fireEvent.click(previous);
        expect(list.scrollBy).not.toHaveBeenCalled();
        expect(next).not.toHaveAttribute("aria-disabled");

        fireEvent.click(next);
        expect(list.scrollBy).toHaveBeenCalledWith({ left: 320 });
        fireEvent.scroll(list);

        expect(previous).not.toHaveAttribute("aria-disabled");
        expect(previous).not.toHaveAttribute("tabindex");
    });

    it("управляет прокруткой с клавиатуры и отключает кнопку у конца списка", async () => {
        const user = userEvent.setup();
        render(<ProductCarousel title="Рекомендуемые товары" products={products} />);

        const section = screen.getByRole("region", { name: "Рекомендуемые товары" });
        const list = within(section).getByRole("list", { name: "Рекомендуемые товары" });
        const next = within(section).getByRole("button", {
            name: "Прокрутить «Рекомендуемые товары» вперёд",
        });
        mockScroll(list);

        next.focus();
        await user.keyboard("{Enter}");
        fireEvent.scroll(list);
        expect(next).not.toHaveAttribute("aria-disabled");

        await user.keyboard(" ");
        fireEvent.scroll(list);

        expect(list.scrollBy).toHaveBeenCalledTimes(2);
        expect(next).toHaveAttribute("aria-disabled", "true");
        expect(next).toHaveAttribute("tabindex", "-1");
        expect(next).toHaveFocus();
        await user.keyboard("{Enter}");
        await user.keyboard(" ");
        fireEvent.click(next);
        expect(list.scrollBy).toHaveBeenCalledTimes(2);
    });

    it("отключает обе кнопки, если лента помещается целиком", () => {
        render(<ProductCarousel title="Рекомендуемые товары" products={products} />);

        const section = screen.getByRole("region", { name: "Рекомендуемые товары" });
        const list = within(section).getByRole("list", { name: "Рекомендуемые товары" });
        Object.defineProperties(list, {
            clientWidth: { configurable: true, value: 960 },
            scrollWidth: { configurable: true, value: 960 },
            scrollLeft: { configurable: true, value: 0 },
        });
        fireEvent.scroll(list);

        expect(
            within(section).getByRole("button", {
                name: "Прокрутить «Рекомендуемые товары» назад",
            }),
        ).toHaveAttribute("aria-disabled", "true");
        expect(
            within(section).getByRole("button", {
                name: "Прокрутить «Рекомендуемые товары» вперёд",
            }),
        ).toHaveAttribute("aria-disabled", "true");
    });
});
