import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCartStore } from "@/entities/cart";
import type { ProductAvailability } from "@/entities/product";

import { ProductPurchase } from "./ProductPurchase";

const { validatePurchase } = vi.hoisted(() => ({ validatePurchase: vi.fn() }));

vi.mock("../api/validatePurchase", () => ({ validatePurchase }));

const sizes = [
    { value: "80×200", label: "80×200", price: 1000 },
    { value: "160×200", label: "160×200", price: 2000 },
];

type Props = Parameters<typeof ProductPurchase>[0];

function makeProps(overrides: Partial<Props> = {}): Props {
    return {
        productId: "product-1",
        slug: "velsa-classic",
        name: "Вельса Классик",
        price: 1000,
        image: { src: "/images/catalog/mattress.jpg", alt: "Матрас" },
        sizes,
        availability: "in_stock",
        maxQuantity: 99,
        ...overrides,
    };
}

function mockAvailability(availability: ProductAvailability, maxQuantity: number) {
    validatePurchase.mockResolvedValue({ availability, maxQuantity });
}

describe("ProductPurchase", () => {
    beforeEach(() => {
        useCartStore.setState({ items: [] });
        validatePurchase.mockReset();
        mockAvailability("in_stock", 99);
    });

    it("показывает цену первого размера и меняет её при выборе", async () => {
        const user = userEvent.setup();
        render(<ProductPurchase {...makeProps()} />);

        expect(screen.getAllByText(/1[\s\u00a0\u202f]000[\s\u00a0\u202f]₽/).length).toBeGreaterThan(
            0,
        );

        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");

        expect(screen.getAllByText(/2[\s\u00a0\u202f]000[\s\u00a0\u202f]₽/).length).toBeGreaterThan(
            0,
        );
    });

    it("добавляет выбранный размер и количество после серверной проверки", async () => {
        const user = userEvent.setup();
        render(<ProductPurchase {...makeProps()} />);

        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");
        await user.clear(screen.getByLabelText("Количество"));
        await user.type(screen.getByLabelText("Количество"), "2");
        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);

        await waitFor(() => {
            expect(validatePurchase).toHaveBeenCalledWith({
                productId: "product-1",
                size: "160×200",
                quantity: 2,
            });
        });
        expect(useCartStore.getState().items).toEqual([
            expect.objectContaining({
                productId: "product-1",
                size: "160×200",
                price: 2000,
                quantity: 2,
            }),
        ]);
        expect(screen.getByRole("status")).toHaveTextContent("Товар добавлен в корзину");
    });

    it.each(["", "0", "-2", "1.5"])(
        "не покупает прежнее количество при вводе «%s»",
        async (value) => {
            const user = userEvent.setup();
            render(<ProductPurchase {...makeProps()} />);
            const quantity = screen.getByLabelText("Количество");
            const buy = screen.getAllByRole("button", { name: "В корзину" })[0];
            await user.clear(quantity);
            await user.type(quantity, "5");
            await user.clear(quantity);
            if (value) await user.type(quantity, value);
            await user.click(buy);

            expect(validatePurchase).not.toHaveBeenCalled();
            expect(useCartStore.getState().items).toHaveLength(0);
            expect(quantity).toHaveFocus();
            expect(quantity).toHaveAttribute("aria-invalid", "true");
            expect(quantity).toHaveAccessibleDescription(/целое количество от 1 до 99/i);
            await user.clear(quantity);
            await user.type(quantity, "2");
            expect(quantity).not.toHaveAttribute("aria-invalid", "true");
            await user.click(buy);
            expect(useCartStore.getState().items[0].quantity).toBe(2);
        },
    );

    it("объясняет ограничение количества и убирает старый результат при правке", async () => {
        const user = userEvent.setup();
        render(<ProductPurchase {...makeProps({ maxQuantity: 12 })} />);
        const quantity = screen.getByLabelText("Количество");
        const status = screen.getByRole("status");
        await user.clear(quantity);
        await user.type(quantity, "20");
        expect(quantity).toHaveValue(12);
        expect(status).toHaveTextContent(/ограничено.*12/i);
        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);
        expect(status).toHaveTextContent("Товар добавлен");
        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");
        expect(status).toBeEmptyDOMElement();
        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);
        await user.click(screen.getByRole("button", { name: "Уменьшить количество" }));
        expect(status).toBeEmptyDOMElement();
    });

    it("сохраняет фокус, блокирует правку и повтор при ожидании, допускает повтор после ошибки", async () => {
        const user = userEvent.setup();
        render(<ProductPurchase {...makeProps()} />);
        const buy = screen.getAllByRole("button", { name: "В корзину" })[0];
        const sticky = screen.getByRole("button", { name: /быстрая покупка/ });
        const status = screen.getByRole("status");
        await user.click(screen.getByRole("button", { name: "Увеличить количество" }));
        await user.click(buy);
        expect(status).toHaveTextContent("Товар добавлен");

        let rejectRequest!: (error: Error) => void;
        validatePurchase.mockImplementationOnce(
            () =>
                new Promise((_resolve, reject) => {
                    rejectRequest = reject;
                }),
        );
        await user.keyboard("{Enter}");
        expect(status).toHaveTextContent(/проверяем наличие/i);
        expect(buy).toHaveFocus();
        for (const button of [buy, sticky]) {
            expect(button).toHaveAttribute("aria-busy", "true");
            expect(button).toHaveAttribute("aria-disabled", "true");
        }
        expect(screen.getByLabelText("Размеры")).toBeDisabled();
        expect(screen.getByLabelText("Количество")).toBeDisabled();
        expect(screen.getByRole("button", { name: "Увеличить количество" })).toBeDisabled();
        expect(screen.getByRole("button", { name: "Уменьшить количество" })).toBeDisabled();

        await user.keyboard("{Enter}");
        expect(validatePurchase).toHaveBeenCalledTimes(2);
        rejectRequest(new Error("internal details"));
        await waitFor(() => expect(status).toHaveTextContent(/не удалось проверить наличие/i));
        expect(status).not.toHaveTextContent("internal details");
        expect(buy).toHaveFocus();
        expect(screen.getByLabelText("Размеры")).toBeEnabled();
        expect(useCartStore.getState().items[0].quantity).toBe(2);
        await user.keyboard("{Enter}");
        expect(status).toHaveTextContent("Товар добавлен");
        expect(useCartStore.getState().items[0].quantity).toBe(4);
    });

    it("не добавляет товар без размеров", () => {
        render(<ProductPurchase {...makeProps({ sizes: [] })} />);

        expect(screen.getByRole("option", { name: "Нет размеров" })).toBeInTheDocument();
        for (const button of screen.getAllByRole("button", { name: "В корзину" })) {
            expect(button).toBeDisabled();
        }
    });

    it("показывает мобильную панель с ценой", () => {
        render(<ProductPurchase {...makeProps()} />);

        const sticky = screen.getByRole("region", { name: "Быстрая покупка" });
        expect(sticky).toHaveTextContent(/1[\s\u00a0\u202f]000[\s\u00a0\u202f]₽/);
    });

    it("для товара без остатка показывает состояние и недоступные кнопки", async () => {
        const user = userEvent.setup();
        render(
            <ProductPurchase {...makeProps({ availability: "out_of_stock", maxQuantity: 0 })} />,
        );

        expect(screen.getByText("Нет в наличии", { selector: "p" })).toBeInTheDocument();
        const buttons = screen.getAllByRole("button", { name: /Нет в наличии/ });
        expect(buttons.length).toBeGreaterThan(0);
        for (const button of buttons) {
            expect(button).toBeDisabled();
        }
        expect(screen.getByLabelText("Количество")).toBeDisabled();

        await user.click(buttons[0]);
        expect(validatePurchase).not.toHaveBeenCalled();
    });

    it("для товара под заказ показывает подсказку и оформляет предзаказ", async () => {
        const user = userEvent.setup();
        mockAvailability("preorder", 99);
        render(<ProductPurchase {...makeProps({ availability: "preorder", maxQuantity: 99 })} />);

        expect(screen.getByText("Под заказ", { selector: "p" })).toBeInTheDocument();
        expect(screen.getByText(/Менеджер уточнит сроки после оформления/)).toBeInTheDocument();

        await user.click(screen.getAllByRole("button", { name: "Оформить предзаказ" })[0]);

        await waitFor(() => {
            expect(useCartStore.getState().items).toHaveLength(1);
        });
        expect(screen.getByRole("status")).toHaveTextContent("Товар добавлен в корзину");
    });

    it("ограничивает количество остатком и поясняет изменение", async () => {
        const user = userEvent.setup();
        mockAvailability("in_stock", 2);
        render(<ProductPurchase {...makeProps()} />);

        await user.clear(screen.getByLabelText("Количество"));
        await user.type(screen.getByLabelText("Количество"), "5");
        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);

        await waitFor(() => {
            expect(useCartStore.getState().items).toEqual([
                expect.objectContaining({ quantity: 2 }),
            ]);
        });
        expect(screen.getByLabelText("Количество")).toHaveValue(2);
        expect(screen.getByRole("status")).toHaveTextContent("В наличии 2 шт.");
    });

    it("проверяет общую доступность после ответа сервера и не затирает уже добавленное", async () => {
        const user = userEvent.setup();
        const props = makeProps();
        const { productId, slug, name, price } = props;
        const earlier = { productId, slug, name, price, size: "80×200" };
        validatePurchase.mockImplementationOnce(async () => {
            // Между отправкой запроса и его ответом корзина изменилась.
            useCartStore.getState().addItem(earlier, 4);
            return { availability: "in_stock", maxQuantity: 5 };
        });
        render(<ProductPurchase {...props} />);
        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");
        const quantity = screen.getByLabelText("Количество");
        await user.clear(quantity);
        await user.type(quantity, "3");
        const buy = screen.getAllByRole("button", { name: "В корзину" })[0];
        await user.click(buy);

        expect(useCartStore.getState().items).toMatchObject([
            { size: "80×200", quantity: 4 },
            { size: "160×200", quantity: 1 },
        ]);
        expect(screen.getByRole("status")).toHaveTextContent("Добавили в корзину: 160×200, 1 шт.");
        expect(quantity).toHaveValue(1);

        mockAvailability("in_stock", 3);
        await user.click(buy);
        expect(screen.getByRole("status")).toHaveTextContent(/уже в корзине/i);
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([4, 1]);

        mockAvailability("in_stock", 6);
        await user.click(buy);
        expect(screen.getByRole("status")).toHaveTextContent("Товар добавлен в корзину");
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([4, 2]);
    });

    it("отличает предел одной позиции от остатка 120 единиц для двух размеров", async () => {
        const user = userEvent.setup();
        const props = makeProps();
        render(<ProductPurchase {...props} />);
        const quantity = screen.getByLabelText("Количество");
        const buy = screen.getAllByRole("button", { name: "В корзину" })[0];
        await user.clear(quantity);
        await user.type(quantity, "99");
        await user.click(buy);
        validatePurchase.mockResolvedValue({
            availability: "in_stock",
            maxQuantity: 99,
            maxAdditional: 21,
        });
        await user.click(buy);
        expect(screen.getByRole("status")).toHaveTextContent(/не более 99/i);
        expect(screen.getByRole("status")).not.toHaveTextContent(/остаток уже в корзине/i);

        await user.selectOptions(screen.getByLabelText("Размеры"), "160×200");
        await user.click(buy);
        expect(validatePurchase).toHaveBeenLastCalledWith({
            productId: props.productId,
            size: "160×200",
            quantity: 99,
            inCart: 99,
        });
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([99, 21]);
        expect(screen.getByRole("status")).toHaveTextContent("Добавили в корзину: 160×200, 21 шт.");
        expect(screen.getByRole("status")).not.toHaveTextContent("В наличии 99");
        validatePurchase.mockResolvedValue({
            availability: "in_stock",
            maxQuantity: 99,
            maxAdditional: 0,
        });
        await user.click(buy);
        expect(screen.getByRole("status")).toHaveTextContent(/остаток уже в корзине/i);
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([99, 21]);
    });

    it("не расходует рассчитанную прибавку, если корзина поменялась во время запроса", async () => {
        const user = userEvent.setup();
        const props = makeProps();
        const { productId, slug, name, price } = props;
        const earlier = { productId, slug, name, price, size: "160×200" };
        useCartStore.getState().addItem(earlier, 99);
        validatePurchase.mockImplementationOnce(async () => {
            useCartStore.getState().setQuantity(productId, 50, earlier.size);
            return { availability: "in_stock", maxQuantity: 99, maxAdditional: 0 };
        });
        render(<ProductPurchase {...props} />);
        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);
        expect(screen.getByRole("status")).toHaveTextContent(/корзина изменилась/i);
        expect(useCartStore.getState().items.map((item) => item.quantity)).toEqual([50]);
    });

    it("при повторном предзаказе показывает добавленное количество и предел размера", async () => {
        const user = userEvent.setup();
        const props = makeProps({ availability: "preorder" });
        const { productId, slug, name, price } = props;
        useCartStore.getState().addItem({ productId, slug, name, price, size: "80×200" }, 98);
        mockAvailability("preorder", 99);
        render(<ProductPurchase {...props} />);

        const quantity = screen.getByLabelText("Количество");
        await user.clear(quantity);
        await user.type(quantity, "3");
        const buy = screen.getByRole("button", { name: /предзаказ, быстрая покупка/ });
        await user.click(buy);
        expect(screen.getByRole("status")).toHaveTextContent("Добавили в корзину: 80×200, 1 шт.");
        expect(screen.getByRole("status")).not.toHaveTextContent("В наличии");
        await user.click(buy);
        expect(screen.getByRole("status")).toHaveTextContent(/не более 99/i);
        expect(useCartStore.getState().items[0].quantity).toBe(99);
    });

    it("отменяет добавление, если товар стал недоступен", async () => {
        const user = userEvent.setup();
        mockAvailability("out_of_stock", 0);
        render(<ProductPurchase {...makeProps()} />);

        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);

        await waitFor(() => {
            expect(screen.getByRole("status")).toHaveTextContent("Товара нет в наличии");
        });
        expect(useCartStore.getState().items).toHaveLength(0);
        expect(screen.getByText("Нет в наличии", { selector: "p" })).toBeInTheDocument();
    });

    it("показывает нейтральное сообщение, если проверка не удалась", async () => {
        const user = userEvent.setup();
        validatePurchase.mockResolvedValue(null);
        render(<ProductPurchase {...makeProps()} />);

        await user.click(screen.getAllByRole("button", { name: "В корзину" })[0]);

        await waitFor(() => {
            expect(screen.getByRole("status")).toHaveTextContent("Не удалось проверить наличие");
        });
        expect(useCartStore.getState().items).toHaveLength(0);
    });
});
