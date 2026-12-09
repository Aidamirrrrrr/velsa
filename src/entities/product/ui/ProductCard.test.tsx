import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ProductCard, type ProductCardProps } from "./ProductCard";

const product: ProductCardProps["product"] = {
    id: "virginia-premium",
    href: "/catalog/mattresses/virginia-premium",
    name: "Вирджиния Премиум",
    description: "Матрас ортопедический, коллекция «Премиум»",
    image: { src: "/images/mattress.webp", alt: "Матрас Вирджиния Премиум" },
    badges: [
        { label: "Хит", type: "hit" },
        { label: "Новинка", type: "new" },
    ],
    availability: "in_stock",
    characteristics: [
        { icon: "other-rigidity-2", label: "Жёсткость", value: "Средняя" },
        { icon: "arrow-up-down-3", label: "Высота", value: "28 см" },
        { icon: "other-kg-2", label: "Нагрузка", value: "140 кг" },
    ],
    sizes: [
        { value: "80x200", label: "80×200 см", price: 32538 },
        { value: "90x200", label: "90×200 см", price: 34900 },
    ],
};

describe("Карточка товара", () => {
    it("показывает сведения, бейджи и начальную цену выбранного размера", () => {
        render(<ProductCard product={product} />);

        expect(
            screen.getByRole("heading", { level: 3, name: product.name }).querySelector("a"),
        ).toHaveAttribute("href", product.href);
        expect(screen.getAllByRole("link")).toHaveLength(1);
        expect(screen.getByAltText(product.image.alt)).toBeInTheDocument();
        expect(screen.getByText("Матрас ортопедический, коллекция «Премиум»")).toBeInTheDocument();
        expect(screen.getByText("Хит")).toBeInTheDocument();
        expect(screen.getByText("Новинка")).toBeInTheDocument();
        expect(screen.getByText("Жёсткость:").nextElementSibling).toHaveAttribute(
            "aria-hidden",
            "true",
        );
        expect(screen.getByText("Жёсткость:").parentElement).toHaveTextContent("Жёсткость:Средняя");
        expect(screen.getByRole("combobox", { name: "Размер" })).toHaveValue("80x200");
        expect(screen.getByText(/32\s538\s₽/u)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Убрать из избранного" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        expect(
            screen.getByRole("button", { name: "В корзину" }).querySelector("span[style]"),
        ).toHaveStyle({ "--icon-src": "url(/icons/other-shopping-cart-2.svg)" });
    });

    it("обновляет цену и сообщает родителю о новом размере", async () => {
        const user = userEvent.setup();
        const onSizeChange = vi.fn();
        render(<ProductCard product={product} onSizeChange={onSizeChange} />);

        await user.selectOptions(screen.getByRole("combobox", { name: "Размер" }), "90x200");

        expect(screen.getByText(/34\s900\s₽/u)).toBeInTheDocument();
        expect(onSizeChange).toHaveBeenCalledWith("90x200");
    });

    it("вызывает действия избранного и корзины с выбранным размером", async () => {
        const user = userEvent.setup();
        const onFavoriteToggle = vi.fn();
        const onAddToCart = vi.fn();
        render(
            <ProductCard
                product={product}
                defaultSize="90x200"
                isFavorite={false}
                onFavoriteToggle={onFavoriteToggle}
                onAddToCart={onAddToCart}
            />,
        );

        await user.click(screen.getByRole("button", { name: "Добавить в избранное" }));
        await user.click(screen.getByRole("button", { name: "В корзину" }));

        expect(onFavoriteToggle).toHaveBeenCalledWith(product.id);
        expect(onAddToCart).toHaveBeenCalledWith(product.id, "90x200");
    });

    it("показывает «Нет в наличии» и не вызывает корзину для товара без остатка", async () => {
        const user = userEvent.setup();
        const onAddToCart = vi.fn();
        render(
            <ProductCard
                product={{ ...product, availability: "out_of_stock" }}
                onAddToCart={onAddToCart}
            />,
        );

        expect(screen.getByText("Нет в наличии", { selector: "p" })).toBeInTheDocument();
        const button = screen.getByRole("button", { name: "Нет в наличии" });
        expect(button).toBeDisabled();

        await user.click(button);
        expect(onAddToCart).not.toHaveBeenCalled();
    });

    it("показывает «Под заказ» и оставляет корзину доступной", async () => {
        const user = userEvent.setup();
        const onAddToCart = vi.fn();
        render(
            <ProductCard
                product={{ ...product, availability: "preorder" }}
                onAddToCart={onAddToCart}
            />,
        );

        expect(screen.getByText("Под заказ", { selector: "p" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "В корзину" }));
        expect(onAddToCart).toHaveBeenCalledWith(product.id, "80x200");
    });

    it("отображает компактный вариант без необязательного описания и бейджей", () => {
        const compactProduct = { ...product, description: undefined, badges: undefined };
        const { container } = render(<ProductCard product={compactProduct} size="small" />);

        expect(container.firstElementChild).toHaveAttribute("data-size", "small");
        expect(
            screen.queryByText("Матрас ортопедический, коллекция «Премиум»"),
        ).not.toBeInTheDocument();
        expect(screen.queryByText("Хит")).not.toBeInTheDocument();
        expect(screen.getByText("Вирджиния Премиум")).toBeInTheDocument();
        expect(screen.getByText("Средняя").previousElementSibling).toHaveStyle({
            "--icon-size": "12px",
        });
    });

    it("позволяет выбрать уровень заголовка для контекста страницы", () => {
        render(<ProductCard product={product} headingLevel={2} />);

        expect(screen.getByRole("heading", { level: 2, name: product.name })).toBeInTheDocument();
    });

    it("включает приоритетную загрузку изображения только по запросу страницы", () => {
        render(<ProductCard product={product} priority />);

        expect(screen.getByAltText(product.image.alt)).toHaveAttribute("loading", "eager");
        expect(screen.getByAltText(product.image.alt)).toHaveAttribute("fetchpriority", "high");
    });
});
