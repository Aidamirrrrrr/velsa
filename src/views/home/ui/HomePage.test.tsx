import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomePage } from "./HomePage";

describe("Главная страница", () => {
    it("содержит один h1 с заголовком первого экрана", () => {
        render(<HomePage />);

        const headings = screen.getAllByRole("heading", { level: 1 });
        expect(headings).toHaveLength(1);
        expect(headings[0]).toHaveTextContent("Большой выбор матрасов от производителя");
    });

    it("ведёт с первого экрана в каталог матрасов", () => {
        render(<HomePage />);

        expect(screen.getByRole("link", { name: "Смотреть все матрасы" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
    });

    it("показывает четыре преимущества с заголовками третьего уровня", () => {
        render(<HomePage />);

        const section = screen.getByRole("region", { name: "Преимущества Velsa" });
        const titles = within(section)
            .getAllByRole("heading", { level: 3 })
            .map((heading) => heading.textContent);
        expect(titles).toEqual([
            "Мы фабрика",
            "Нестандартные размеры",
            "Гарантия качества",
            "Гибкие цены",
        ]);
    });

    it("даёт ссылки на три категории каталога с изображениями", () => {
        render(<HomePage />);

        const section = screen.getByRole("region", { name: "Категории товаров" });
        const links = within(section).getAllByRole("link");
        expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
            ["Матрасы", "/catalog/mattresses"],
            ["Топперы и чехлы", "/catalog/toppers"],
            ["Подушки", "/catalog/pillows"],
        ]);
        for (const link of links) {
            expect(within(link).getByRole("img")).toHaveAccessibleName();
        }
    });

    it("рендерит SEO-текст и восемь причин выбрать Velsa", () => {
        render(<HomePage />);

        expect(
            screen.getByRole("heading", { level: 2, name: "Матрасы для дома, гостиниц и отелей" }),
        ).toBeInTheDocument();
        expect(screen.getByText(/создает идеальные условия/)).toBeInTheDocument();

        const reasons = screen.getByRole("region", { name: "Выбирайте матрасы Velsa:" });
        expect(within(reasons).getAllByRole("listitem")).toHaveLength(8);
    });
});
