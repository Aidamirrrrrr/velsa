import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ProductCardProduct } from "@/entities/product";

import { HomeProductCarousel } from "./HomeProductCarousel";

const products: ProductCardProduct[] = Array.from({ length: 5 }, (_, index) => ({
    id: `product-${index + 1}`,
    href: `/product/mattress-${index + 1}`,
    name: `Матрас ${index + 1}`,
    image: { src: "/images/catalog/mattress.jpg", alt: `Матрас ${index + 1}` },
    availability: "in_stock",
    characteristics: [],
    sizes: [{ value: "160x200", label: "160x200", price: 42000 }],
}));

describe("Карусель товаров главной", () => {
    it("показывает карточки в именованном разделе и обновляет границы прокрутки", () => {
        render(<HomeProductCarousel title="Хиты продаж" products={products} />);

        const section = screen.getByRole("region", { name: "Хиты продаж" });
        const list = within(section).getByRole("list", { name: "Хиты продаж" });
        const previous = within(section).getByRole("button", {
            name: "Прокрутить «Хиты продаж» назад",
        });
        const next = within(section).getByRole("button", {
            name: "Прокрутить «Хиты продаж» вперёд",
        });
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

        expect(list.querySelectorAll(":scope > li")).toHaveLength(5);
        expect(previous).toBeDisabled();
        expect(next).toBeEnabled();
        expect(within(section).getByRole("link", { name: "Матрас 1" })).toHaveAttribute(
            "href",
            "/product/mattress-1",
        );

        fireEvent.click(next);
        expect(list.scrollBy).toHaveBeenCalledWith({ left: 320 });
        fireEvent.scroll(list);

        expect(previous).toBeEnabled();
        expect(next).toBeEnabled();
    });

    it("отключает обе кнопки, если весь список помещается", () => {
        render(<HomeProductCarousel title="Хиты продаж" products={products.slice(0, 2)} />);

        const section = screen.getByRole("region", { name: "Хиты продаж" });
        const list = within(section).getByRole("list", { name: "Хиты продаж" });
        Object.defineProperties(list, {
            clientWidth: { configurable: true, value: 960 },
            scrollWidth: { configurable: true, value: 960 },
            scrollLeft: { configurable: true, value: 0 },
        });
        fireEvent.scroll(list);

        expect(
            within(section).getByRole("button", { name: "Прокрутить «Хиты продаж» назад" }),
        ).toBeDisabled();
        expect(
            within(section).getByRole("button", { name: "Прокрутить «Хиты продаж» вперёд" }),
        ).toBeDisabled();
    });

    it("активирует прокрутку клавиатурой и отключает кнопку на конце списка", async () => {
        const user = userEvent.setup();
        render(<HomeProductCarousel title="Новинки" products={products} />);

        const section = screen.getByRole("region", { name: "Новинки" });
        const list = within(section).getByRole("list", { name: "Новинки" });
        const next = within(section).getByRole("button", {
            name: "Прокрутить «Новинки» вперёд",
        });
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

        next.focus();
        await user.keyboard("{Enter}");
        fireEvent.scroll(list);
        expect(next).toBeEnabled();

        await user.keyboard(" ");
        fireEvent.scroll(list);

        expect(list.scrollBy).toHaveBeenCalledTimes(2);
        expect(list.scrollBy).toHaveBeenLastCalledWith({ left: 320 });
        expect(next).toBeDisabled();
    });
});
