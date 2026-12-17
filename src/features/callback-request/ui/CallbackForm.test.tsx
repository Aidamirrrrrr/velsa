import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CallbackForm } from "./CallbackForm";

const { requestCallback } = vi.hoisted(() => ({ requestCallback: vi.fn() }));

vi.mock("../api/actions", () => ({ requestCallback }));

describe("CallbackForm", () => {
    it("по умолчанию отправляет заявку с источником каталога", () => {
        const { container } = render(<CallbackForm />);

        expect(container.querySelector('input[name="source"]')).toHaveValue("catalog-category");
    });

    it("передаёт источник главной в скрытое поле", () => {
        const { container } = render(<CallbackForm source="home" />);

        expect(container.querySelector('input[name="source"]')).toHaveValue("home");
    });

    it("передаёт источник страницы товара в скрытое поле", () => {
        const { container } = render(<CallbackForm source="product" />);

        expect(container.querySelector('input[name="source"]')).toHaveValue("product");
    });

    it("показывает поле «Город» с флагом", () => {
        render(<CallbackForm source="home" withCity />);

        expect(screen.getByLabelText("Город")).toHaveAttribute("name", "city");
        expect(screen.getByLabelText("Город")).toHaveAttribute("autocomplete", "address-level2");
    });

    it("не показывает поле «Город» без флага", () => {
        render(<CallbackForm />);

        expect(screen.queryByLabelText("Город")).not.toBeInTheDocument();
    });

    it("показывает поля компании и email только по флагу", () => {
        const { rerender } = render(<CallbackForm />);

        expect(screen.queryByLabelText("Компания")).not.toBeInTheDocument();
        expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();

        rerender(<CallbackForm source="partners" withBusinessContacts />);

        expect(screen.getByLabelText("Компания")).toHaveAttribute("name", "company");
        expect(screen.getByLabelText("Компания")).toHaveAttribute("autocomplete", "organization");
        expect(screen.getByLabelText("Email")).toHaveAttribute("name", "email");
        expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
        expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "email");
    });

    it("показывает ошибки сервера и восстанавливает значения B2B-полей", async () => {
        requestCallback.mockResolvedValueOnce({
            status: "error",
            errors: {
                company: "Укажите название компании.",
                email: "Укажите корректный email.",
            },
            values: {
                name: "Анна",
                phone: "+7 900 123-45-67",
                company: "ООО Вельса",
                email: "invalid",
                consent: true,
            },
        });

        render(<CallbackForm source="partners" withBusinessContacts />);
        fireEvent.submit(screen.getByLabelText("Компания").closest("form")!);

        await waitFor(() => {
            expect(screen.getByLabelText("Компания")).toHaveValue("ООО Вельса");
            expect(screen.getByLabelText("Email")).toHaveValue("invalid");
        });
        expect(screen.getByText("Укажите название компании.")).toBeInTheDocument();
        expect(screen.getByText("Укажите корректный email.")).toBeInTheDocument();
        expect(screen.getByLabelText("Компания")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    });

    it("показывает вторую кнопку рядом с отправкой", () => {
        render(
            <CallbackForm
                source="home"
                secondaryAction={<a href="tel:+78000000000">Позвонить нам</a>}
            />,
        );

        expect(screen.getByRole("link", { name: "Позвонить нам" })).toHaveAttribute(
            "href",
            "tel:+78000000000",
        );
        expect(screen.getByRole("button", { name: "Отправить" })).toBeInTheDocument();
    });

    it("без второй кнопки оставляет только отправку", () => {
        render(<CallbackForm />);

        expect(screen.getAllByRole("button")).toHaveLength(1);
    });
});
