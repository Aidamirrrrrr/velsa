import { fireEvent, render, screen } from "@testing-library/react";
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

    it("возвращает потерянный фокус на край диалога в обоих направлениях", async () => {
        const user = userEvent.setup();
        render(
            <>
                <button type="button">За окном</button>
                <Modal open title="Окно" onClose={() => undefined}>
                    <input aria-label="Заметка" />
                    <button type="button">Продолжить</button>
                </Modal>
            </>,
        );
        const dialog = screen.getByRole("dialog", { name: "Окно" });
        const outside = screen.getByRole("button", { name: "За окном" });
        const close = screen.getByRole("button", { name: "Закрыть" });
        const proceed = screen.getByRole("button", { name: "Продолжить" });

        outside.focus();
        expect(outside).toHaveFocus();
        await user.tab();
        expect(close).toHaveFocus();

        outside.focus();
        await user.tab({ shift: true });
        expect(proceed).toHaveFocus();

        dialog.focus();
        await user.tab({ shift: true });
        expect(proceed).toHaveFocus();

        const input = screen.getByRole("textbox", { name: "Заметка" });
        await user.type(input, "Текст");
        expect(input).toHaveValue("Текст");
    });

    it("возвращает Tab с отключённой кнопки, когда браузер ещё считает её активной", () => {
        const view = (pending: boolean) => (
            <Modal open title="Окно" onClose={() => undefined}>
                <button type="button" disabled={pending}>
                    Сохранить
                </button>
            </Modal>
        );
        const { rerender } = render(view(false));
        const submit = screen.getByRole("button", { name: "Сохранить" });
        submit.focus();
        rerender(view(true));
        expect(submit).toBeDisabled();
        expect(submit).toHaveFocus();

        fireEvent.keyDown(document, { key: "Tab" });
        expect(screen.getByRole("button", { name: "Закрыть" })).toHaveFocus();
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
