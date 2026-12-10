import { render, screen, waitFor } from "@testing-library/react";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useFavoritesStore } from "@/features/toggle-favorite";
import type { CatalogProduct } from "../api/catalog";
import { ProductGrid } from "./ProductGrid";
import { SimilarProducts } from "@/views/product-page/ui/SimilarProducts";

const product: CatalogProduct = {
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

describe("общее состояние избранного в карточках", () => {
    beforeEach(() => {
        localStorage.clear();
        useFavoritesStore.setState({ productIds: [], hasHydrated: false });
    });

    it("сохраняет выбор между каталогом и блоком похожих товаров", async () => {
        const user = userEvent.setup();
        const { unmount } = render(<ProductGrid products={[product]} />);

        await user.click(screen.getByRole("button", { name: "Добавить в избранное" }));
        expect(screen.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        unmount();
        const { unmount: unmountSimilar } = render(<SimilarProducts products={[product]} />);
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
        render(<ProductGrid products={[product]} />);
        expect(await screen.findByRole("button", { name: "Добавить в избранное" })).toHaveAttribute(
            "aria-pressed",
            "false",
        );
    });

    it("восстанавливает избранное после гидратации без предупреждения о разметке", async () => {
        localStorage.setItem(
            "velsa-favorites",
            JSON.stringify({ state: { productIds: [product.id] }, version: 1 }),
        );

        const element = <ProductGrid products={[product]} />;
        const serverMarkup = renderToString(element);
        expect(serverMarkup).toContain('aria-label="Добавить в избранное"');

        const container = document.createElement("div");
        container.innerHTML = serverMarkup;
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

            expect(consoleError).not.toHaveBeenCalled();
        } finally {
            await act(async () => root?.unmount());
            consoleError.mockRestore();
            vi.unstubAllGlobals();
            container.remove();
        }
    });
});
