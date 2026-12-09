import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CallbackForm } from "./CallbackForm";

vi.mock("../api/actions", () => ({ requestCallback: vi.fn() }));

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
