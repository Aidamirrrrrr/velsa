import { renderToString } from "react-dom/server";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCartStore } from "@/entities/cart";

import { PolicyContext } from "@/shared/ui/consent/ConsentField";
import { CheckoutForm as OriginalCheckoutForm } from "./CheckoutForm";

function CheckoutForm(props: React.ComponentProps<typeof OriginalCheckoutForm>) {
    return (
        <PolicyContext value="isolated-fixture">
            <OriginalCheckoutForm
                options={{
                    sessionTag: "",
                    addresses: [],
                    delivery: [],
                    payment: [],
                    offerVersion: "isolated-fixture",
                }}
                {...props}
            />
        </PolicyContext>
    );
}

const { createOrder } = vi.hoisted(() => ({ createOrder: vi.fn() }));

vi.mock("../api/actions", () => ({ createOrder }));

const item = {
    productId: "m1",
    slug: "virginia",
    name: "Вирджиния Премиум",
    price: 52000,
    quantity: 2,
    size: "160x200",
};

describe("Форма оформления заказа", () => {
    beforeEach(() => {
        createOrder.mockReset();
        useCartStore.setState({ items: [] });
    });

    it("на сервере не создаёт ключ и не публикует поле попытки", () => {
        const random = vi.spyOn(crypto, "randomUUID");
        try {
            const html = renderToString(<CheckoutForm />);
            expect(html).not.toContain("idempotencyKey");
            expect(random).not.toHaveBeenCalled();
        } finally {
            random.mockRestore();
        }
    });
    it("при пустой корзине предлагает перейти в каталог", () => {
        render(<CheckoutForm />);

        expect(screen.getByRole("heading", { name: "В корзине пока нет товаров" })).toBeVisible();
        expect(screen.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
    });

    it("показывает состав, итог и отправляет только идентификаторы и количество", () => {
        useCartStore.setState({ items: [item] });
        const { container } = render(<CheckoutForm aside={<p>Как купить</p>} />);

        const list = screen.getByRole("list", { name: "Состав заказа" });
        expect(within(list).getByText(/Вирджиния Премиум, 160x200 × 2/)).toBeInTheDocument();
        expect(screen.getByText("Как купить")).toBeInTheDocument();

        const payload = container.querySelector<HTMLInputElement>('input[name="items"]');
        expect(JSON.parse(payload?.value ?? "[]")).toEqual([
            { productId: "m1", size: "160x200", quantity: 2 },
        ]);
        const key = container.querySelector<HTMLInputElement>('input[name="idempotencyKey"]');
        expect(key?.value).toMatch(/^[0-9a-f-]{36}$/);
    });

    it("не принимает заказ без утверждённой оферты и оставляет ссылку на документ", () => {
        useCartStore.setState({ items: [item] });
        render(<CheckoutForm options={undefined} />);
        expect(screen.getByRole("link", { name: "Публичная оферта" })).toHaveAttribute(
            "href",
            "/offer",
        );
        expect(
            screen.getByRole("checkbox", { name: "Принимаю условия публичной оферты" }),
        ).toBeDisabled();
        expect(screen.getByRole("button", { name: "Оформить заказ" })).toBeDisabled();
    });
    it("после успешного заказа показывает номер и очищает корзину", async () => {
        const user = userEvent.setup();
        useCartStore.setState({ items: [item] });
        createOrder.mockResolvedValue({ status: "success", orderId: 42 });
        render(<CheckoutForm />);

        await user.click(screen.getByRole("button", { name: "Оформить заказ" }));

        expect(await screen.findByRole("heading", { name: "Заказ № 42 оформлен" })).toBeVisible();
        expect(useCartStore.getState().items).toEqual([]);
    });

    it("сохраняет адрес и пожелания после ошибки и передаёт их при повторе", async () => {
        const user = userEvent.setup();
        useCartStore.setState({ items: [item] });
        createOrder
            .mockResolvedValueOnce({ status: "error", errors: { name: "Укажите имя" } })
            .mockResolvedValueOnce({ status: "success", orderId: 42 });
        render(
            <CheckoutForm
                options={{
                    sessionTag: "current",
                    addresses: [{ id: "home", address: "Тестовый город, дом 1" }],
                    delivery: ["Курьер"],
                    payment: ["Картой"],
                    offerVersion: "isolated-fixture",
                }}
            />,
        );

        const address = screen.getByLabelText("Адрес из личного кабинета");
        const delivery = screen.getByLabelText("Предпочтительный способ доставки");
        const payment = screen.getByLabelText("Предпочтительный способ оплаты");
        const submit = screen.getByRole("button", { name: "Оформить заказ" });
        await user.selectOptions(address, "home");
        await user.selectOptions(delivery, "Курьер");
        await user.selectOptions(payment, "Картой");
        await user.click(submit);

        expect(await screen.findByText("Укажите имя")).toBeVisible();
        expect(address).toHaveValue("home");
        expect(delivery).toHaveValue("Курьер");
        expect(payment).toHaveValue("Картой");
        await user.type(screen.getByLabelText("Имя*"), "Анна");
        await user.click(submit);
        expect(await screen.findByText("Заказ № 42 оформлен")).toBeVisible();
        const retry: FormData = createOrder.mock.calls[1][1];
        expect(retry.get("addressId")).toBe("home");
        expect(retry.get("delivery")).toBe("Курьер");
        expect(retry.get("payment")).toBe("Картой");
    });

    it("не переносит согласия на новые редакции и выбор в другую сессию", async () => {
        const user = userEvent.setup();
        useCartStore.setState({ items: [item] });
        createOrder.mockResolvedValue({
            status: "error",
            errors: { name: "Укажите имя" },
            values: { name: "", phone: "", comment: "", consent: true },
        });
        const form = (sessionTag: string, version: string) => (
            <PolicyContext value={version}>
                <OriginalCheckoutForm
                    options={{
                        sessionTag,
                        addresses: [{ id: "home", address: "Тестовый город, дом 1" }],
                        delivery: [],
                        payment: [],
                        offerVersion: version,
                    }}
                />
            </PolicyContext>
        );
        const { rerender } = render(form("first", "v1"));
        const address = () => screen.getByLabelText("Адрес из личного кабинета");
        const privacy = () => screen.getByLabelText("Согласен на обработку персональных данных");
        const offer = () => screen.getByLabelText("Принимаю условия публичной оферты");
        await user.selectOptions(address(), "home");
        await user.click(privacy());
        await user.click(offer());
        await user.click(screen.getByRole("button", { name: "Оформить заказ" }));
        expect(await screen.findByText("Укажите имя")).toBeVisible();
        expect(privacy()).toBeChecked();
        expect(offer()).toBeChecked();

        rerender(form("first", "v2"));
        expect(privacy()).not.toBeChecked();
        expect(offer()).not.toBeChecked();
        expect(address()).toHaveValue("home");
        rerender(form("second", "v2"));
        expect(address()).toHaveValue("");
    });

    it("показывает ошибку сервера и сохраняет корзину", async () => {
        const user = userEvent.setup();
        useCartStore.setState({ items: [item] });
        createOrder.mockResolvedValue({
            status: "error",
            message: "«Вирджиния Премиум» закончился.",
        });
        render(<CheckoutForm />);

        await user.click(screen.getByRole("button", { name: "Оформить заказ" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("закончился");
        expect(useCartStore.getState().items).toHaveLength(1);
    });
});
