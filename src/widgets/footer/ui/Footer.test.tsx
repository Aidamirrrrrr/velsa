import { render, screen } from "@testing-library/react";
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

    it("раскрывает и сворачивает раздел в аккордеоне", async () => {
        const user = userEvent.setup();
        render(<Footer />);

        const button = screen.getByRole("button", { name: "О компании" });
        const panelId = button.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;

        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(panel).toHaveAttribute("hidden");

        await user.click(button);

        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(panel).not.toHaveAttribute("hidden");

        await user.click(button);

        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(panel).toHaveAttribute("hidden");
    });
});
