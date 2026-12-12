import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PartnersPage } from "./PartnersPage";

describe("Страница для оптовых клиентов", () => {
    it("рендерит один заголовок, крошки, фактический контент, контакты и B2B-форму", () => {
        render(<PartnersPage />);

        expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Стать партнером");
        expect(
            screen.getByRole("heading", { level: 2, name: "Преимущества работы с нами" }),
        ).toBeInTheDocument();

        const breadcrumbs = screen.getByRole("navigation", { name: "Хлебные крошки" });
        expect(within(breadcrumbs).getByRole("link", { name: "Главная" })).toHaveAttribute(
            "href",
            "/",
        );
        expect(within(breadcrumbs).getByRole("link", { name: "Партнерам" })).toHaveAttribute(
            "aria-current",
            "page",
        );

        expect(screen.getByText(/стандартных и нестандартных размеров/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Написать письмо" })).toHaveAttribute(
            "href",
            "mailto:velsa-matrases@mail.ru",
        );
        expect(screen.getByRole("textbox", { name: "Компания" })).toBeRequired();
        expect(screen.getByRole("textbox", { name: "Email" })).toBeRequired();
    });
});
