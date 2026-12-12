import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Footer } from "./Footer";

describe("Футер", () => {
    it("показывает разделы, контакты и юридические ссылки", () => {
        render(<Footer />);

        expect(screen.getAllByRole("link", { name: "Матрасы" }).length).toBeGreaterThan(0);
        expect(screen.getAllByRole("link", { name: "Доставка и оплата" }).length).toBeGreaterThan(
            0,
        );
        expect(screen.getAllByRole("link", { name: "ВКонтакте" }).length).toBeGreaterThan(0);
        expect(screen.getByRole("link", { name: "Оферта" })).toHaveAttribute("href", "/offer");
        expect(screen.getByRole("link", { name: "8 800 000-00-00" })).toHaveAttribute(
            "href",
            "tel:+78000000000",
        );
    });

    it("связывает нативное раскрытие раздела с доступным состоянием", async () => {
        const user = userEvent.setup();
        render(<Footer />);

        const button = screen.getByRole("button", { name: "О компании" });
        const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
        if (!panel) throw new Error("Нет связанной панели раздела");
        const group = button.closest("details");

        expect(group).toContainElement(panel);
        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(group).not.toHaveAttribute("open");

        await user.click(button);

        await waitFor(() => expect(button).toHaveAttribute("aria-expanded", "true"));
        expect(group).toHaveAttribute("open");
        expect(within(panel).getByRole("link", { name: "Контакты" })).toHaveAttribute(
            "href",
            "/about#about-contacts",
        );

        await user.click(button);

        await waitFor(() => expect(button).toHaveAttribute("aria-expanded", "false"));
        expect(group).not.toHaveAttribute("open");
    });
});
