import { render, screen, waitFor, within } from "@testing-library/react";
import { act, type ComponentProps } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCartStore } from "@/entities/cart";
import { useFavoritesStore } from "@/features/toggle-favorite";

import { ProductDiscovery } from "./ProductDiscovery";

const product: ComponentProps<typeof ProductDiscovery>["products"][number] = {
    id: "favorite-test-product",
    slug: "favorite-test-product",
    href: "/product/favorite-test-product",
    name: "Тестовый матрас",
    image: { src: "/images/catalog/mattress.jpg", alt: "Тестовый матрас" },
    availability: "in_stock",
    characteristics: [],
    sizes: [{ value: "80x200", label: "80×200 см", price: 20000 }],
    priceBySize: { "80x200": 20000 },
};

describe("карточки в каталоге и похожих товарах", () => {
    beforeEach(() => {
        localStorage.clear();
        useCartStore.setState({ items: [] });
        useFavoritesStore.setState({ productIds: [], hasHydrated: false });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each([
        { layout: "сетка", rowTitle: undefined },
        { layout: "ряд", rowTitle: "Похожие товары" },
    ])("сохраняет карточку и цену при смене ширины: $layout", async ({ rowTitle }) => {
        const user = userEvent.setup();
        const media = Object.assign(new EventTarget(), { matches: false });
        vi.stubGlobal("matchMedia", () => media);
        const secondSize = { value: "90x200", label: "90×200 см", price: 25000 };
        render(
            <ProductDiscovery
                rowTitle={rowTitle}
                products={[
                    {
                        ...product,
                        sizes: [...product.sizes, secondSize],
                        priceBySize: { ...product.priceBySize, "90x200": secondSize.price },
                    },
                ]}
            />,
        );

        const card = screen.getByRole("article");
        const sizes = screen.getByRole("combobox", { name: "Размер" });
        await user.selectOptions(sizes, "90x200");
        await user.click(screen.getByRole("button", { name: "Добавить в избранное" }));
        act(() => {
            media.matches = true;
            media.dispatchEvent(new Event("change"));
        });

        expect(screen.getByRole("article")).toBe(card);
        expect(card).toHaveAttribute("data-size", "small");
        expect(sizes).toHaveValue("90x200");
        expect(card).toHaveTextContent("25 000 ₽");
        expect(screen.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        await user.click(screen.getByRole("button", { name: "В корзину" }));
        expect(useCartStore.getState().items).toMatchObject([
            {
                productId: product.id,
                quantity: 1,
                size: "90x200",
                price: 25000,
            },
        ]);
    });

    it("навигация относится к своему ряду и недоступна без переполнения", () => {
        render(
            <ProductDiscovery
                rowTitle="Похожие товары"
                products={[{ ...product, availability: "out_of_stock" }]}
            />,
        );

        const row = screen.getByRole("list", { name: "Похожие товары" });
        for (const direction of ["назад", "вперёд"]) {
            const button = screen.getByRole("button", {
                name: "Прокрутить «Похожие товары» " + direction,
            });
            expect(button).toHaveAttribute("aria-controls", row.id);
            expect(button).toBeDisabled();
        }
        expect(screen.getByRole("button", { name: "Нет в наличии" })).toBeDisabled();
    });

    it("сохраняет выбор между каталогом и блоком похожих товаров", async () => {
        const user = userEvent.setup();
        const { unmount } = render(<ProductDiscovery products={[product]} />);

        await user.click(screen.getByRole("button", { name: "Добавить в избранное" }));
        expect(screen.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        unmount();
        const { unmount: unmountSimilar } = render(
            <ProductDiscovery rowTitle="Похожие товары" products={[product]} />,
        );
        const removeFavorite = await screen.findByRole("button", {
            name: "Убрать из избранного",
        });
        expect(removeFavorite).toHaveAttribute("aria-pressed", "true");

        await user.click(removeFavorite);
        expect(screen.getByRole("button", { name: "Добавить в избранное" })).toHaveAttribute(
            "aria-pressed",
            "false",
        );

        unmountSimilar();
        render(<ProductDiscovery products={[product]} />);
        expect(await screen.findByRole("button", { name: "Добавить в избранное" })).toHaveAttribute(
            "aria-pressed",
            "false",
        );
    });

    it("включает действия только после перехода на Small и восстанавливает избранное без ошибок гидратации", async () => {
        vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: true }));
        localStorage.setItem(
            "velsa-favorites",
            JSON.stringify({ state: { productIds: [product.id] }, version: 1 }),
        );

        const element = <ProductDiscovery products={[product]} />;
        const serverMarkup = renderToString(element);
        expect(serverMarkup).toContain('aria-label="Добавить в избранное"');

        const container = document.createElement("div");
        container.innerHTML = serverMarkup;
        const card = container.querySelector("article");
        expect(card).toHaveAttribute("data-size", "normal");
        expect(card?.querySelector("a")).toHaveAttribute("href", product.href);
        expect(card?.querySelector("select")).toBeDisabled();
        expect(card?.querySelector("button[aria-pressed]")).toBeDisabled();
        expect(within(container).getByRole("button", { name: "В корзину" })).toBeDisabled();
        document.body.append(container);
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
        let root: ReturnType<typeof hydrateRoot> | undefined;

        try {
            await act(async () => {
                root = hydrateRoot(container, element);
            });

            await waitFor(() => {
                expect(
                    container.querySelector('button[aria-label="Убрать из избранного"]'),
                ).toHaveAttribute("aria-pressed", "true");
            });

            expect(card).toHaveAttribute("data-size", "small");
            expect(card?.querySelector("select")).toBeEnabled();
            expect(card?.querySelector("button[aria-pressed]")).toBeEnabled();
            expect(within(container).getByRole("button", { name: "В корзину" })).toBeEnabled();
            expect(consoleError).not.toHaveBeenCalled();
        } finally {
            await act(async () => root?.unmount());
            consoleError.mockRestore();
            vi.unstubAllGlobals();
            container.remove();
        }
    });
});
