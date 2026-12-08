import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CatalogMenu } from "./CatalogMenu";

describe("Меню каталога", () => {
    it("открывается по кнопке и показывает категории", async () => {
        const user = userEvent.setup();
        render(<CatalogMenu />);

        const button = screen.getByRole("button", { name: "Каталог" });
        expect(button).toHaveAttribute("aria-expanded", "false");

        await user.click(button);

        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("link", { name: /Матрасы/ })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
        expect(screen.getByRole("link", { name: /Подушки/ })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Смотреть весь каталог" })).toHaveAttribute(
            "href",
            "/catalog",
        );
    });

    it("закрывается по Escape и возвращает фокус на кнопку", async () => {
        const user = userEvent.setup();
        render(<CatalogMenu />);

        const button = screen.getByRole("button", { name: "Каталог" });
        await user.click(button);
        await user.keyboard("{Escape}");

        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(button).toHaveFocus();
        expect(screen.queryByRole("link", { name: /Матрасы/ })).not.toBeInTheDocument();
    });

    it("закрывается по клику вне панели", async () => {
        const user = userEvent.setup();
        render(<CatalogMenu />);

        const button = screen.getByRole("button", { name: "Каталог" });
        await user.click(button);
        await user.click(document.body);

        expect(button).toHaveAttribute("aria-expanded", "false");
    });
});
