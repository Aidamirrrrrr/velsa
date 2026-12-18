import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProductCardProduct } from "@/entities/product";
import { contacts } from "@/shared/config";
import type { HomeProductCarousels } from "@/views/home";

import { HomePage } from "./HomePage";

const emptyCarousels: HomeProductCarousels = { hits: [], newItems: [] };

const hitProduct: ProductCardProduct = {
    id: "hit-1",
    href: "/product/hit-mattress",
    name: "Матрас-хит",
    image: { src: "/images/catalog/mattress.jpg", alt: "Матрас-хит" },
    availability: "in_stock",
    characteristics: [],
    sizes: [{ value: "160x200", label: "160x200", price: 42000 }],
};

const newProduct: ProductCardProduct = {
    ...hitProduct,
    id: "new-1",
    href: "/product/new-mattress",
    name: "Новый матрас",
};

function renderHomePage(productCarousels = emptyCarousels) {
    return render(<HomePage productCarousels={productCarousels} />);
}

describe("Главная страница", () => {
    it("содержит один h1 с заголовком первого экрана", () => {
        renderHomePage();

        const headings = screen.getAllByRole("heading", { level: 1 });
        expect(headings).toHaveLength(1);
        expect(headings[0]).toHaveTextContent("Большой выбор матрасов от производителя");
    });

    it("ведёт с первого экрана в каталог матрасов", () => {
        renderHomePage();

        expect(screen.getByRole("link", { name: "Смотреть все матрасы" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
    });

    it("показывает четыре преимущества с заголовками третьего уровня", () => {
        renderHomePage();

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
        renderHomePage();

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

    it("показывает товары в секциях хитов и новинок", () => {
        renderHomePage({ hits: [hitProduct], newItems: [newProduct] });

        const hits = screen.getByRole("region", { name: "Хиты продаж" });
        expect(hits).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Матрас-хит" })).toHaveAttribute(
            "href",
            "/product/hit-mattress",
        );
        const newItems = screen.getByRole("region", { name: "Новинки" });
        expect(newItems).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Новый матрас" })).toHaveAttribute(
            "href",
            "/product/new-mattress",
        );

        const hitList = within(hits).getByRole("list", { name: "Хиты продаж" });
        const newItemsList = within(newItems).getByRole("list", { name: "Новинки" });
        const controlledLists = [
            within(hits).getByRole("button", { name: "Прокрутить «Хиты продаж» назад" }),
            within(hits).getByRole("button", { name: "Прокрутить «Хиты продаж» вперёд" }),
            within(newItems).getByRole("button", { name: "Прокрутить «Новинки» назад" }),
            within(newItems).getByRole("button", { name: "Прокрутить «Новинки» вперёд" }),
        ].map((button) => button.getAttribute("aria-controls"));

        expect(new Set(controlledLists)).toEqual(new Set([hitList.id, newItemsList.id]));
    });

    it("не показывает секцию, если для неё нет товаров", () => {
        renderHomePage({ hits: [hitProduct], newItems: [] });

        expect(screen.getByRole("region", { name: "Хиты продаж" })).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Новинки" })).not.toBeInTheDocument();
    });

    it("показывает форму подбора матраса между каруселями", () => {
        renderHomePage({ hits: [hitProduct], newItems: [newProduct] });

        const hits = screen.getByRole("region", { name: "Хиты продаж" });
        const picker = screen.getByRole("region", { name: "Не знаете, какой матрас выбрать?" });
        const newItems = screen.getByRole("region", { name: "Новинки" });

        expect(hits.compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(picker.compareDocumentPosition(newItems) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );

        expect(within(picker).getByRole("heading", { level: 2 })).toHaveTextContent(
            "Не знаете, какой матрас выбрать?",
        );
        expect(within(picker).getByRole("link", { name: "Позвонить нам" })).toHaveAttribute(
            "href",
            contacts.phoneHref,
        );
        expect(within(picker).getByRole("textbox", { name: "Ваше имя" })).toBeInTheDocument();
        expect(within(picker).getByRole("textbox", { name: "Телефон" })).toBeInTheDocument();
        expect(
            within(picker).getByRole("checkbox", { name: /Согласен на обработку/ }),
        ).toBeInTheDocument();
        expect(picker.querySelector('input[name="source"]')).toHaveValue("home");
    });

    it("рендерит SEO-текст и восемь причин выбрать Velsa", () => {
        renderHomePage();

        expect(
            screen.getByRole("heading", { level: 2, name: "Матрасы для дома, гостиниц и отелей" }),
        ).toBeInTheDocument();
        expect(screen.getByText(/создает идеальные условия/)).toBeInTheDocument();

        const reasons = screen.getByRole("region", { name: "Выбирайте матрасы Velsa:" });
        expect(within(reasons).getAllByRole("listitem")).toHaveLength(8);
    });
});
