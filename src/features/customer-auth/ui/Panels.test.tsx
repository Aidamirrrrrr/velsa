import { renderToString } from "react-dom/server";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { requestLogin, confirmLogin, updateName, logout } from "../api/actions";
import { LoginPanel } from "./LoginPanel";
import { ConfirmPanel } from "./ConfirmPanel";
import { AccountPanel } from "./AccountPanel";

vi.mock("../api/actions", () => ({
    requestLogin: vi.fn(),
    confirmLogin: vi.fn(),
    updateName: vi.fn(),
    logout: vi.fn(),
}));

afterEach(() => {
    window.history.replaceState(null, "", "/");
    vi.resetAllMocks();
});

describe("Личный кабинет", () => {
    it("не предлагает форму при отсутствии настроек отправки", () => {
        render(<LoginPanel mode="offline" />);
        expect(screen.getByText("Вход временно недоступен")).toBeVisible();
        expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    it("не включает рабочий канал без утверждённой политики", () => {
        render(<LoginPanel mode="yandex" />);
        expect(screen.getByText("Вход временно недоступен")).toBeVisible();
        expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });
    it("объясняет ошибки, блокирует частую повторную отправку и даёт исправить адрес", async () => {
        const user = userEvent.setup();
        vi.mocked(requestLogin)
            .mockResolvedValueOnce("invalid")
            .mockResolvedValueOnce("sent")
            .mockResolvedValueOnce("unavailable");
        render(<LoginPanel mode="local" />);
        const field = screen.getByRole("textbox", { name: "Электронная почта" });
        await user.type(field, "customer");
        await user.click(screen.getByRole("button", { name: "Получить ссылку" }));
        await waitFor(() => expect(field).toHaveFocus());
        expect(field).toHaveAccessibleDescription("Введите корректный адрес электронной почты");
        await user.type(field, "@example.test{Enter}");
        expect(await screen.findByRole("status")).toHaveTextContent("в этом же браузере");
        expect(screen.getByRole("button", { name: /Повторить через/ })).toBeDisabled();
        await user.click(screen.getByRole("button", { name: "Изменить почту" }));
        await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
        expect(screen.getByRole("textbox")).toHaveValue("customer@example.test");
        await user.click(screen.getByRole("button", { name: "Получить ссылку" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось отправить письмо");
    });

    it("очищает адрес и не подтверждает вход до явного нажатия кнопки", async () => {
        const user = userEvent.setup();
        vi.mocked(confirmLogin).mockResolvedValueOnce("invalid");
        window.history.replaceState(null, "", "/login/confirm#test-token");
        const server = document.createElement("div");
        server.innerHTML = renderToString(<ConfirmPanel />);
        expect(server.querySelector("button[type=submit]")).toBeDisabled();
        expect(server.innerHTML).not.toContain("test-token");
        render(<ConfirmPanel />);
        expect(confirmLogin).not.toHaveBeenCalled();
        expect(window.location.hash).toBe("");
        expect(document.body.innerHTML).not.toContain("test-token");
        await user.click(screen.getByRole("button", { name: "Подтвердить вход" }));
        expect(vi.mocked(confirmLogin).mock.calls[0]?.[0].get("token")).toBe("test-token");
        expect(await screen.findByRole("alert")).toHaveTextContent("другом браузере");
        await waitFor(() =>
            expect(screen.getByRole("link", { name: /Запросить новую ссылку/ })).toHaveFocus(),
        );
        expect(screen.getByRole("link", { name: /Запросить новую ссылку/ })).toHaveAttribute(
            "href",
            "/login",
        );
    });

    it("показывает статус сохранения имени, не даёт править почту и сообщает об ошибке выхода", async () => {
        const user = userEvent.setup();
        vi.mocked(updateName).mockResolvedValueOnce("saved");
        vi.mocked(logout).mockResolvedValueOnce("unavailable");
        render(<AccountPanel profile={{ email: "customer@example.test", name: null }} />);
        expect(screen.getAllByRole("textbox")).toHaveLength(1);
        expect(screen.getByText("customer@example.test")).toBeVisible();
        const field = screen.getByRole("textbox", { name: "Имя" });
        await user.type(field, "Анна{Enter}");
        expect(await screen.findByRole("status")).toHaveTextContent("Изменения сохранены");
        await user.clear(field);
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Выйти" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось выйти");
    });
});
