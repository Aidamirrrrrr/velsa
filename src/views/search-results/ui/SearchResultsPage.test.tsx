import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProductCardProduct } from "@/entities/product";

import { SearchResultsPage } from "./SearchResultsPage";

const product: ProductCardProduct = {
    id: "product-classic",
    href: "/product/velsa-classic",
    name: "Вельса Классик",
    description: "Матрас на независимом пружинном блоке.",
    image: { src: "/images/catalog/mattress.jpg", alt: "Матрас Вельса Классик" },
    availability: "in_stock",
    characteristics: [{ icon: "other-rigidity-2", label: "Жёсткость", value: "Средняя" }],
    sizes: [{ value: "90x200", label: "90×200 см", price: 32538 }],
};

describe("SearchResultsPage", () => {
    it("показывает счётчик, запрос в форме и карточку найденного товара", () => {
        render(<SearchResultsPage query="Классик" products={[product]} />);

        expect(screen.getByRole("heading", { level: 1, name: "Результаты поиска" })).toBeVisible();
        expect(screen.getByText("Найдено товаров: 1")).toBeVisible();
        expect(screen.getByRole("searchbox", { name: "Поиск по сайту" })).toHaveValue("Классик");
        expect(
            screen.getByRole("heading", { level: 2, name: "Вельса Классик" }).querySelector("a"),
        ).toHaveAttribute("href", "/product/velsa-classic");
        expect(screen.queryByRole("button", { name: "Добавить в избранное" })).toBeNull();
        expect(screen.queryByRole("button", { name: "В корзину" })).toBeNull();
    });

    it("объясняет пустой запрос", () => {
        render(<SearchResultsPage query={null} products={[]} />);

        expect(screen.getByRole("status")).toHaveTextContent("Введите запрос для поиска товаров.");
        expect(screen.getByRole("searchbox", { name: "Поиск по сайту" })).toHaveValue("");
    });

    it("сохраняет запрос и объявляет об отсутствии совпадений", () => {
        render(<SearchResultsPage query="несуществующий товар" products={[]} />);

        expect(screen.getByRole("status")).toHaveTextContent(/товары не найдены\./i);
        expect(screen.getByRole("status")).toHaveTextContent("несуществующий товар");
        expect(screen.getByRole("searchbox", { name: "Поиск по сайту" })).toHaveValue(
            "несуществующий товар",
        );
    });
});
