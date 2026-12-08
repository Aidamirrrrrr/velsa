import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { MobileMenu } from "./MobileMenu";

describe("Мобильное меню", () => {
    it("открывает диалог и держит фокус внутри", async () => {
        const user = userEvent.setup();
        render(<MobileMenu />);

        const button = screen.getByRole("button", { name: "Меню" });
        await user.click(button);

        const dialog = screen.getByRole("dialog", { name: "Меню" });
        expect(dialog).toBeInTheDocument();
        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(dialog).toContainElement(document.activeElement as HTMLElement);
        expect(document.body.style.overflow).toBe("hidden");
    });

    it("закрывается по Escape и возвращает фокус на кнопку", async () => {
        const user = userEvent.setup();
        render(<MobileMenu />);

        const button = screen.getByRole("button", { name: "Меню" });
        await user.click(button);
        await user.keyboard("{Escape}");

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(button).toHaveFocus();
        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(document.body.style.overflow).not.toBe("hidden");
    });

    it("закрывается после выбора ссылки", async () => {
        const user = userEvent.setup();
        render(<MobileMenu />);

        await user.click(screen.getByRole("button", { name: "Меню" }));
        const link = screen.getByRole("link", { name: "О компании" });
        expect(link).toHaveAttribute("href", "/about");

        await user.click(link);

        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
