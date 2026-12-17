import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DesignersPage } from "./DesignersPage";

describe("Страница для дизайнеров", () => {
    it("рендерит один заголовок, крошки, контент и B2B-форму", () => {
        render(<DesignersPage />);

        expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "Предлагаем партнерство дизайнерам интерьера",
        );
        expect(
            screen.getByRole("heading", {
                level: 2,
                name: "Преимущества работы с нами",
            }),
        ).toBeInTheDocument();

        const breadcrumbs = screen.getByRole("navigation", { name: "Хлебные крошки" });
        expect(within(breadcrumbs).getByRole("link", { name: "Главная" })).toHaveAttribute(
            "href",
            "/",
        );
        expect(within(breadcrumbs).getByRole("link", { name: "Партнерам" })).toHaveAttribute(
            "href",
            "/partners",
        );
        expect(within(breadcrumbs).getByRole("link", { name: "Дизайнерам" })).toHaveAttribute(
            "aria-current",
            "page",
        );

        expect(screen.getByText(/анатомическим и ортопедическим эффектом/)).toBeInTheDocument();
        expect(screen.getByRole("textbox", { name: "Компания" })).toBeRequired();
        expect(screen.getByRole("textbox", { name: "Email" })).toBeRequired();
    });
});
