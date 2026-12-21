import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Tabs } from "./Tabs";

const items = [
    { value: "a", label: "Описание", content: "Текст A" },
    { value: "b", label: "Уход", content: "Текст B", disabled: true },
    { value: "c", label: "Доставка", content: "Текст C" },
];

describe("Tabs", () => {
    it("связывает вкладки и панели и оставляет скрытый текст в разметке", () => {
        render(<Tabs items={items} aria-label="Сведения" />);
        const tab = screen.getByRole("tab", { name: "Описание" });
        expect(tab).toHaveAttribute("aria-selected", "true");
        expect(tab).toHaveAttribute("tabindex", "0");
        const panel = screen.getByRole("tabpanel", { name: "Описание" });
        expect(tab.getAttribute("aria-controls")).toBe(panel.id);
        expect(screen.getByText("Текст C", { selector: "[hidden]" })).toBeInTheDocument();
    });

    it("переключает стрелками, пропускает недоступные и замыкает по кругу", async () => {
        const user = userEvent.setup();
        render(<Tabs items={items} />);
        screen.getByRole("tab", { name: "Описание" }).focus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Доставка" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
        expect(screen.getByRole("tab", { name: "Доставка" })).toHaveFocus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
        await user.keyboard("{End}");
        expect(screen.getByRole("tab", { name: "Доставка" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
        await user.keyboard("{Home}");
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
    });

    it("после активной вкладки переводит Tab на её текстовую панель", async () => {
        const user = userEvent.setup();
        render(
            <>
                <Tabs items={items} />
                <button type="button">После вкладок</button>
            </>,
        );
        await user.tab();
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("tabpanel", { name: "Описание" })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("button", { name: "После вкладок" })).toHaveFocus();
    });

    it("считает две стрелки от фактического фокуса, пока значение задаёт родитель", async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const enabledItems = items.map((item) => ({ ...item, disabled: false }));
        render(<Tabs items={enabledItems} value="a" onValueChange={onValueChange} />);
        const initial = screen.getByRole("tab", { name: "Описание" });
        initial.focus();

        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Уход" })).toHaveFocus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Доставка" })).toHaveFocus();
        expect(initial).toHaveAttribute("aria-selected", "true");
        expect(onValueChange).toHaveBeenNthCalledWith(1, "b");
        expect(onValueChange).toHaveBeenNthCalledWith(2, "c");
    });

    it("не выбирает недоступную вкладку мышью", async () => {
        const user = userEvent.setup();
        render(<Tabs items={items} />);
        const disabled = screen.getByRole("tab", { name: "Уход" });
        expect(disabled).toHaveAttribute("aria-disabled", "true");
        await user.click(disabled);
        expect(disabled).toHaveAttribute("aria-selected", "false");
    });

    it("в управляемом режиме сообщает о выборе и не меняет его сам", async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Tabs items={items} value="a" onValueChange={onValueChange} />);
        await user.click(screen.getByRole("tab", { name: "Доставка" }));
        expect(onValueChange).toHaveBeenCalledWith("c");
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
    });

    it("откатывается к первой доступной вкладке при неверном или недоступном значении", () => {
        const { rerender } = render(<Tabs items={items} defaultValue="missing" />);
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveAttribute("tabindex", "0");
        rerender(<Tabs items={items} value="b" />);
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
    });

    it("не перехватывает сочетания с Alt", async () => {
        const user = userEvent.setup();
        render(<Tabs items={items} />);
        screen.getByRole("tab", { name: "Описание" }).focus();
        await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
        expect(screen.getByRole("tab", { name: "Описание" })).toHaveAttribute(
            "aria-selected",
            "true",
        );
    });
});
