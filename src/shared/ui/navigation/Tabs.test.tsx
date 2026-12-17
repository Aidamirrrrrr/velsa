import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { Tabs } from "./Tabs";
describe("Вкладки", () => {
    it("поддерживают стрелки, крайние позиции и связь панели с подписью", async () => {
        const user = userEvent.setup();
        render(
            <Tabs
                label="Просмотр"
                items={[
                    { label: "Поля", content: "Список полей" },
                    { label: "Действия", content: "Список действий" },
                ]}
            />,
        );
        await user.tab();
        expect(screen.getByRole("tab", { name: "Поля" })).toHaveFocus();
        await user.keyboard("{ArrowLeft}");
        expect(screen.getByRole("tab", { name: "Действия" })).toHaveFocus();
        expect(screen.getByRole("tabpanel", { name: "Действия" })).toHaveTextContent(
            "Список действий",
        );
        await user.keyboard("{Home}");
        expect(screen.getByRole("tab", { name: "Поля" })).toHaveAttribute("aria-selected", "true");
        await user.keyboard("{End}{ArrowRight}");
        expect(screen.getByRole("tab", { name: "Поля" })).toHaveFocus();
    });
});
