import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, afterEach } from "vitest";
import { CompareButton, ComparisonNotice } from "./CompareButton";
import { replaceSelection } from "../model/store";

afterEach(() => {
    vi.restoreAllMocks();
    act(() => replaceSelection([]));
});

describe("Сравнение с карточки", () => {
    it("переключается с клавиатуры и учитывает очистку в соседней вкладке", async () => {
        const user = userEvent.setup();
        render(
            <>
                <CompareButton productId="first" compact />
                <ComparisonNotice />
            </>,
        );
        const button = screen.getByRole("button", { name: "Добавить в сравнение" });
        button.focus();
        await user.keyboard("{Enter}");
        expect(button).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("status")).toHaveTextContent("Товар добавлен");
        expect(localStorage.getItem("velsa-compare")).toBe('["first"]');
        act(() => {
            localStorage.removeItem("velsa-compare");
            window.dispatchEvent(new StorageEvent("storage", { key: "velsa-compare" }));
        });
        expect(button).toHaveAttribute("aria-pressed", "false");
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
    it("оставляет временный выбор при недоступном хранилище", async () => {
        const user = userEvent.setup();
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw Error("Disabled");
        });
        render(
            <>
                <CompareButton productId="first" />
                <ComparisonNotice />
            </>,
        );
        await user.click(screen.getByRole("button", { name: "Добавить в сравнение" }));
        expect(screen.getByRole("button", { name: "Убрать из сравнения" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        expect(screen.getByRole("status")).toHaveTextContent("до обновления");
    });
});
