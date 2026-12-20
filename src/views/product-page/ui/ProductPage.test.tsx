import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ProductPageData } from "../api/product";
import { ProductPage } from "./ProductPage";

vi.mock("@/features/callback-request", () => ({
    CallbackForm: () => <div data-testid="callback-form" />,
}));

function makeData(overrides: Partial<ProductPageData> = {}): ProductPageData {
    return {
        product: {
            id: "product-1",
            slug: "velsa-classic",
            href: "/product/velsa-classic",
            name: "Вельса Классик",
            description: "Матрас на независимом пружинном блоке.",
            image: { src: "/images/catalog/mattress.jpg", alt: "Матрас Вельса" },
            galleryImages: [{ src: "/images/catalog/mattress.jpg", alt: "Матрас Вельса" }],
            layers: [],
            documents: [],
            characteristics: [
                { icon: "other-rigidity-2", label: "Жёсткость", value: "Средняя" },
                { icon: "arrow-up-down-3", label: "Высота", value: "21 см" },
            ],
            sizes: [{ value: "80×200", label: "80×200", price: 32_538 }],
            price: 32_538,
            priceBySize: { "80×200": 32_538 },
            availability: "in_stock",
            maxQuantity: 12,
        },
        breadcrumbs: [
            { href: "/", label: "Главная" },
            { href: "/catalog/mattresses", label: "Матрасы" },
            { href: "/catalog/spring-mattresses", label: "Пружинные" },
            { href: "/product/velsa-classic", label: "Вельса Классик" },
        ],
        similar: [],
        ...overrides,
    };
}

describe("ProductPage", () => {
    it("показывает заголовок, крошки, характеристики и доставку", () => {
        render(<ProductPage data={makeData()} />);

        expect(
            screen.getByRole("heading", { level: 1, name: "Вельса Классик" }),
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Пружинные" })).toHaveAttribute(
            "href",
            "/catalog/spring-mattresses",
        );
        expect(screen.getByRole("link", { name: "Вельса Классик" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        expect(screen.getByText("Жёсткость")).toBeInTheDocument();
        expect(screen.getByText("21 см")).toBeInTheDocument();
        expect(screen.getByText("Доставка и оплата")).toBeInTheDocument();
        expect(screen.getByTestId("callback-form")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Консультация" })).toHaveAttribute(
            "href",
            "#consultation",
        );
        expect(document.querySelector("#consultation")).not.toBeNull();
    });

    it("не показывает пустые характеристики и описание", () => {
        render(
            <ProductPage
                data={makeData({
                    product: {
                        ...makeData().product,
                        description: undefined,
                        characteristics: [],
                    },
                })}
            />,
        );

        expect(screen.queryByText("Характеристики")).not.toBeInTheDocument();
        expect(screen.queryByText("Описание")).not.toBeInTheDocument();
        expect(screen.getByText("Доставка и оплата")).toBeInTheDocument();
    });

    it("показывает слои матраса и документы товара", () => {
        render(
            <ProductPage
                data={makeData({
                    product: {
                        ...makeData().product,
                        layers: [
                            {
                                id: "layer-1",
                                name: "Пена",
                                description: "Поддерживающий слой.",
                                imageUrl: "/images/layers/foam.webp",
                                imageAlt: "Слой пены",
                            },
                            {
                                id: "layer-2",
                                name: "Пружинный блок",
                                description: "Независимые пружины.",
                                imageUrl: "/images/layers/springs.webp",
                                imageAlt: "Независимый пружинный блок",
                            },
                        ],
                        documents: [
                            {
                                label: "Сертификат соответствия",
                                url: "/documents/certificate.pdf",
                            },
                        ],
                    },
                })}
            />,
        );

        expect(screen.getByRole("heading", { name: "Слои матраса" })).toBeInTheDocument();
        expect(
            screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
        ).toEqual(["Пена", "Пружинный блок"]);
        expect(screen.getByRole("img", { name: "Слой пены" })).toBeInTheDocument();
        expect(screen.getByText("Поддерживающий слой.")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Файлы и документы" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Сертификат соответствия" })).toHaveAttribute(
            "href",
            "/documents/certificate.pdf",
        );
    });

    it("не показывает пустые секции слоёв и документов", () => {
        render(<ProductPage data={makeData()} />);

        expect(screen.queryByRole("heading", { name: "Слои матраса" })).not.toBeInTheDocument();
        expect(
            screen.queryByRole("heading", { name: "Файлы и документы" }),
        ).not.toBeInTheDocument();
    });

    it("показывает похожие товары со ссылками", () => {
        render(
            <ProductPage
                data={makeData({
                    similar: [
                        {
                            id: "product-2",
                            slug: "velsa-comfort",
                            href: "/product/velsa-comfort",
                            name: "Вельса Комфорт",
                            image: { src: "/images/catalog/mattress.jpg", alt: "Матрас" },
                            availability: "in_stock",
                            characteristics: [],
                            sizes: [{ value: "160×200", label: "160×200", price: 38_900 }],
                            priceBySize: { "160×200": 38_900 },
                        },
                    ],
                })}
            />,
        );

        expect(screen.getByRole("heading", { name: "Похожие товары" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Вельса Комфорт" })).toHaveAttribute(
            "href",
            "/product/velsa-comfort",
        );
    });

    it("скрывает блок похожих товаров, когда их нет", () => {
        render(<ProductPage data={makeData()} />);

        expect(screen.queryByRole("heading", { name: "Похожие товары" })).not.toBeInTheDocument();
    });

    it("переключает основное изображение и сохраняет alt у изображений", async () => {
        const user = userEvent.setup();
        render(
            <ProductPage
                data={makeData({
                    product: {
                        ...makeData().product,
                        galleryImages: [
                            { src: "/images/main.jpg", alt: "Матрас спереди" },
                            { src: "/images/side.jpg", alt: "Матрас сбоку" },
                            { src: "/images/layers.jpg", alt: "Слои матраса" },
                        ],
                    },
                })}
            />,
        );

        expect(
            within(
                screen.getByRole("group", { name: "Основное изображение: Матрас спереди" }),
            ).getByRole("img"),
        ).toBeInTheDocument();
        await user.click(
            screen.getByRole("button", { name: "Показать изображение 2 из 3: Матрас сбоку" }),
        );

        expect(
            within(
                screen.getByRole("group", { name: "Основное изображение: Матрас сбоку" }),
            ).getByRole("img"),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Показать изображение 2 из 3: Матрас сбоку" }),
        ).toHaveAttribute("aria-pressed", "true");
        expect(screen.getAllByRole("img").every((image) => image.getAttribute("alt"))).toBe(true);
    });

    it("не показывает миниатюры, если есть только основное изображение", () => {
        render(<ProductPage data={makeData()} />);

        expect(screen.getByRole("img", { name: "Матрас Вельса" })).toBeInTheDocument();
        expect(screen.queryByRole("group", { name: "Выбор изображения" })).not.toBeInTheDocument();
    });

    it.each(["{Enter}", " "])("активирует миниатюру с клавиатуры: %s", async (key) => {
        const user = userEvent.setup();
        render(
            <ProductPage
                data={makeData({
                    product: {
                        ...makeData().product,
                        galleryImages: [
                            { src: "/images/main.jpg", alt: "Матрас спереди" },
                            { src: "/images/side.jpg", alt: "Матрас сбоку" },
                        ],
                    },
                })}
            />,
        );
        const thumbnail = screen.getByRole("button", {
            name: "Показать изображение 2 из 2: Матрас сбоку",
        });
        thumbnail.focus();

        await user.keyboard(key);

        expect(
            within(
                screen.getByRole("group", { name: "Основное изображение: Матрас сбоку" }),
            ).getByRole("img"),
        ).toBeInTheDocument();
    });

    it("добавляет JSON-LD товара", () => {
        const { container } = render(<ProductPage data={makeData()} />);
        const script = container.querySelector('script[type="application/ld+json"]');

        expect(script?.textContent).toContain('"@type":"Product"');
        expect(script?.textContent).toContain('"price":32538');
        expect(script?.textContent).toContain('"availability":"https://schema.org/InStock"');
    });

    it("показывает состояние наличия из данных", () => {
        render(
            <ProductPage
                data={makeData({
                    product: {
                        ...makeData().product,
                        availability: "out_of_stock",
                        maxQuantity: 0,
                    },
                })}
            />,
        );

        expect(screen.getByText("Нет в наличии", { selector: "p" })).toBeInTheDocument();
        for (const button of screen.getAllByRole("button", { name: /Нет в наличии/ })) {
            expect(button).toBeDisabled();
        }
    });
});
