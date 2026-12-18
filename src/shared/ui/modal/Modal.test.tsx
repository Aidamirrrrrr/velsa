import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Modal } from "./Modal";

describe("Модальное окно", () => {
    it("показывает именованный диалог и закрывается по Escape", async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(
            <Modal open title="Размеры матраса" onClose={onClose}>
                <p>Контент</p>
            </Modal>,
        );
        expect(screen.getByRole("dialog", { name: "Размеры матраса" })).toBeInTheDocument();
        await user.keyboard("{Escape}");
        expect(onClose).toHaveBeenCalledOnce();
    });

    it("циклически удерживает фокус внутри диалога", async () => {
        const user = userEvent.setup();
        render(
            <Modal open title="Окно" onClose={() => undefined}>
                <input type="hidden" name="draft" />
                <button type="button">Продолжить</button>
                <button disabled>Недоступно</button>
            </Modal>,
        );
        const closeButton = screen.getByRole("button", { name: "Закрыть" });
        const contentButton = screen.getByRole("button", { name: "Продолжить" });

        expect(closeButton).toHaveFocus();
        await user.tab({ shift: true });
        expect(contentButton).toHaveFocus();
        await user.tab();
        expect(closeButton).toHaveFocus();
    });
});
