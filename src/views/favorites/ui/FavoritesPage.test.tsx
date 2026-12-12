import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCartStore } from "@/entities/cart";
import { useFavoritesStore } from "@/features/toggle-favorite";

import type { FavoriteProduct } from "../api/products";
import { FavoritesPage } from "./FavoritesPage";

const product: FavoriteProduct = {
    id: "favorite-1",
    slug: "favorite-product",
    href: "/product/favorite-product",
    name: "Избранный матрас",
    description: "Матрас для теста",
    image: { src: "/images/catalog/mattress.jpg", alt: "Избранный матрас" },
    availability: "in_stock",
    characteristics: [],
    sizes: [
        { value: "90x200", label: "90×200 см", price: 32000 },
        { value: "160x200", label: "160×200 см", price: 42000 },
    ],
};

const secondProduct: FavoriteProduct = {
    ...product,
    id: "favorite-2",
    slug: "favorite-product-2",
    href: "/product/favorite-product-2",
    name: "Второй матрас",
};

function saveFavorites(productIds: string[]) {
    localStorage.setItem("velsa-favorites", JSON.stringify({ state: { productIds }, version: 1 }));
}

function mockProducts(products: FavoriteProduct[]) {
    return vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ products }), {
            status: 200,
            headers: { "content-type": "application/json" },
        }),
    );
}

describe("FavoritesPage", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        localStorage.clear();
        useFavoritesStore.setState({ productIds: [], hasHydrated: false });
        useCartStore.setState({ items: [] });
    });

    it("keeps the initial server-compatible state while favorites are hydrating", () => {
        saveFavorites([product.id]);
        vi.stubGlobal("fetch", mockProducts([product]));

        render(<FavoritesPage />);

        expect(screen.getByRole("status")).toHaveTextContent("Восстанавливаем избранное");
        expect(screen.queryByRole("article")).toBeNull();
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Избранные товары");
        const path = within(screen.getByRole("navigation", { name: "Хлебные крошки" }));
        expect(path.getByRole("link", { name: "Главная" })).toHaveAttribute("href", "/");
        expect(path.getByRole("link", { name: "Избранные товары" })).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("shows an accessible empty state and catalog link after hydration", async () => {
        vi.stubGlobal("fetch", mockProducts([]));

        render(<FavoritesPage />);

        expect(
            await screen.findByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
        expect(screen.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
    });

    it("renders only returned selected products in the stored order", async () => {
        saveFavorites([product.id, "missing-product", secondProduct.id]);
        vi.stubGlobal("fetch", mockProducts([product, secondProduct]));

        render(<FavoritesPage />);

        const headings = await screen.findAllByRole("heading", { level: 2 });
        expect(headings.map((heading) => heading.textContent)).toEqual([
            product.name,
            secondProduct.name,
        ]);
        expect(screen.getAllByRole("article")).toHaveLength(2);
    });

    it("removes a card from the shared favorites state", async () => {
        const user = userEvent.setup();
        saveFavorites([product.id]);
        const fetchMock = mockProducts([product]).mockResolvedValueOnce(
            new Response(JSON.stringify({ products: [product] }), { status: 200 }),
        );
        fetchMock.mockResolvedValueOnce(
            new Response(JSON.stringify({ products: [] }), { status: 200 }),
        );
        vi.stubGlobal("fetch", fetchMock);

        render(<FavoritesPage />);

        const removeButton = await screen.findByRole("button", { name: "Убрать из избранного" });
        await user.click(removeButton);

        expect(useFavoritesStore.getState().productIds).toEqual([]);
        expect(
            await screen.findByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
    });

    it("adds the selected size to the shared cart and keeps other sizes separate", async () => {
        const user = userEvent.setup();
        saveFavorites([product.id]);
        vi.stubGlobal("fetch", mockProducts([product]));

        render(<FavoritesPage />);

        const article = await screen.findByRole("article");
        const card = within(article);
        const sizeSelect = card.getByRole("combobox", { name: "Размер" });
        await user.selectOptions(sizeSelect, "90x200");
        await user.click(card.getByRole("button", { name: "В корзину" }));
        await user.click(card.getByRole("button", { name: "В корзину" }));
        await user.selectOptions(sizeSelect, "160x200");
        await user.click(card.getByRole("button", { name: "В корзину" }));

        expect(useCartStore.getState().items).toEqual([
            expect.objectContaining({
                productId: product.id,
                size: "90x200",
                price: 32000,
                quantity: 2,
            }),
            expect.objectContaining({
                productId: product.id,
                size: "160x200",
                price: 42000,
                quantity: 1,
            }),
        ]);
    });

    it("ignores unknown IDs and shows the empty state when no product is returned", async () => {
        saveFavorites(["missing-product"]);
        vi.stubGlobal("fetch", mockProducts([]));

        render(<FavoritesPage />);

        await waitFor(() => expect(screen.queryByRole("article")).toBeNull());
        expect(
            await screen.findByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
        expect(screen.getByRole("link", { name: "Перейти в каталог" })).toBeVisible();
    });

    it("keeps the empty state when the browser denies access to localStorage", async () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("Хранилище недоступно");
        });
        vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
            throw new Error("Хранилище недоступно");
        });
        vi.stubGlobal("fetch", mockProducts([]));

        render(<FavoritesPage />);

        expect(
            await screen.findByRole("heading", { level: 2, name: "В избранном пока нет товаров" }),
        ).toBeVisible();
        expect(screen.getByRole("link", { name: "Перейти в каталог" })).toBeVisible();
    });

    it("shows a retry option and catalog link when the products API is unavailable", async () => {
        saveFavorites([product.id]);
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));

        render(<FavoritesPage />);

        expect(
            await screen.findByRole("heading", {
                level: 2,
                name: "Не удалось загрузить избранное",
            }),
        ).toBeVisible();
        expect(screen.getByRole("button", { name: "Повторить загрузку" })).toBeEnabled();
        expect(screen.getByRole("link", { name: "Перейти в каталог" })).toBeVisible();
    });

    it("does not render a malformed product response", async () => {
        saveFavorites([product.id]);
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockResolvedValue(
                    new Response(JSON.stringify({ products: [null] }), { status: 200 }),
                ),
        );

        render(<FavoritesPage />);

        expect(
            await screen.findByRole("heading", {
                level: 2,
                name: "Не удалось загрузить избранное",
            }),
        ).toBeVisible();
        expect(screen.queryByRole("article")).toBeNull();
    });
});
