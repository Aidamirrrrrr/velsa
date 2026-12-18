import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SearchSuggestions } from "./SearchSuggestions";

describe("SearchSuggestions", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    suggestions: [
                        { id: "one", href: "/product/one", name: "Вельса Классик" },
                        { id: "two", href: "/product/two", name: "Вельса Софт" },
                    ],
                }),
            }),
        );
    });

    it("показывает подборку до ввода, управляется клавиатурой и не перехватывает Tab", () => {
        const navigate = vi.fn();
        render(<SearchSuggestions id="site-search" onNavigate={navigate} />);
        const search = screen.getByRole("combobox");
        fireEvent.focus(search);
        expect(screen.getByText("Популярные запросы")).toBeVisible();
        expect(screen.getAllByRole("option")).toHaveLength(5);
        expect(fetch).not.toHaveBeenCalled();
        fireEvent.keyDown(search, { key: "ArrowDown" });
        fireEvent.keyDown(search, { key: "Enter" });
        expect(navigate).toHaveBeenCalledWith("/search?q=" + encodeURIComponent("Пружинные"));
        fireEvent.focus(search);
        fireEvent.blur(search);
        expect(screen.queryByRole("listbox")).toBeNull();
    });
    it("закрытый запрос не открывает меню после ответа", async () => {
        render(<SearchSuggestions id="site-search" />);
        const input = screen.getByRole("combobox");
        fireEvent.change(input, { target: { value: "Вельса" } });
        fireEvent.keyDown(input, { key: "Escape" });
        await act(async () => vi.advanceTimersByTimeAsync(300));
        expect(screen.queryByRole("listbox")).toBeNull();
    });
    it("exposes a labelled combobox and listbox options", async () => {
        render(<SearchSuggestions id="site-search" />);
        const input = screen.getByRole("combobox", { name: "Поиск по сайту" });

        expect(input).toHaveAttribute("aria-autocomplete", "list");
        expect(input).toHaveAttribute("aria-expanded", "false");
        fireEvent.change(input, { target: { value: "матрас" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));

        expect(screen.getByRole("listbox")).toBeInTheDocument();
        expect(screen.getAllByRole("option")).toHaveLength(2);
        expect(input).toHaveAttribute("aria-controls", "site-search-listbox");
    });

    it("supports arrow navigation and Escape", async () => {
        render(<SearchSuggestions id="site-search" />);
        const input = screen.getByRole("combobox", { name: "Поиск по сайту" });
        fireEvent.change(input, { target: { value: "матрас" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));
        expect(screen.getByRole("option", { name: "Вельса Классик" })).toBeInTheDocument();

        fireEvent.keyDown(input, { key: "ArrowDown" });
        expect(input).toHaveAttribute("aria-activedescendant", "site-search-option-one");
        fireEvent.keyDown(input, { key: "ArrowDown" });
        expect(input).toHaveAttribute("aria-activedescendant", "site-search-option-two");
        fireEvent.keyDown(input, { key: "Escape" });

        expect(input).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("selects the active option on Enter and wraps ArrowUp", async () => {
        const onNavigate = vi.fn();
        render(<SearchSuggestions id="site-search" onNavigate={onNavigate} />);
        const input = screen.getByRole("combobox", { name: "Поиск по сайту" });
        fireEvent.change(input, { target: { value: "матрас" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));

        fireEvent.keyDown(input, { key: "ArrowUp" });
        expect(input).toHaveAttribute("aria-activedescendant", "site-search-option-two");
        fireEvent.keyDown(input, { key: "Enter" });
        expect(onNavigate).toHaveBeenCalledWith("/product/two");
    });

    it("ignores a response that arrives after a newer query", async () => {
        type FetchResponse = { ok: boolean; json: () => Promise<unknown> };
        const deferred: {
            resolveFirst?: (value: FetchResponse) => void;
            resolveSecond?: (value: FetchResponse) => void;
        } = {};
        const fetchMock = vi
            .fn()
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        deferred.resolveFirst = resolve;
                    }),
            )
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        deferred.resolveSecond = resolve;
                    }),
            );
        vi.stubGlobal("fetch", fetchMock);
        render(<SearchSuggestions id="site-search" />);
        const input = screen.getByRole("combobox", { name: "Поиск по сайту" });
        fireEvent.change(input, { target: { value: "старый" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));
        fireEvent.change(input, { target: { value: "новый" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));
        deferred.resolveSecond?.({
            ok: true,
            json: async () => ({
                suggestions: [{ id: "new", href: "/new", name: "Новый товар" }],
            }),
        });
        await act(async () => Promise.resolve());
        deferred.resolveFirst?.({
            ok: true,
            json: async () => ({
                suggestions: [{ id: "old", href: "/old", name: "Устаревший товар" }],
            }),
        });
        await act(async () => Promise.resolve());

        expect(screen.getByRole("option", { name: "Новый товар" })).toBeInTheDocument();
        expect(screen.queryByRole("option", { name: "Устаревший товар" })).not.toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("keeps the list collapsed for short input and empty results", async () => {
        render(<SearchSuggestions id="site-search" />);
        const input = screen.getByRole("combobox", { name: "Поиск по сайту" });
        fireEvent.change(input, { target: { value: "м" } });
        await act(async () => vi.advanceTimersByTimeAsync(300));
        expect(fetch).not.toHaveBeenCalled();

        fireEvent.change(input, { target: { value: "матрас" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));
        expect(input).toHaveAttribute("aria-expanded", "true");
        expect(input).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);

        (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
            ok: true,
            json: async () => ({ suggestions: [] }),
        });
        fireEvent.change(input, { target: { value: "не найдено" } });
        await act(async () => vi.advanceTimersByTimeAsync(150));
        expect(screen.getByRole("status")).toHaveTextContent("Подсказки не найдены");
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        expect(input).toHaveAttribute("aria-expanded", "false");
        expect(input).not.toHaveAttribute("aria-controls");
    });
});
