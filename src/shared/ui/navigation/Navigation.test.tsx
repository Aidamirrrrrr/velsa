import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Dropdown, Navigation, Pagination } from "./Navigation";

describe("Элементы навигации", () => {
    it("помечает текущий пункт навигации", () => {
        render(
            <Navigation
                label="Основная навигация"
                items={[
                    { href: "/", label: "Главная", current: true },
                    { href: "/catalog", label: "Каталог" },
                ]}
            />,
        );
        expect(screen.getByRole("navigation", { name: "Основная навигация" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Главная" })).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("переключает страницу и раскрывает меню", async () => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();
        render(
            <>
                <Pagination page={2} pageCount={4} onPageChange={onPageChange} />
                <Dropdown label="Ещё">
                    <a href="/help">Помощь</a>
                </Dropdown>
            </>,
        );
        await user.click(screen.getByRole("button", { name: "3" }));
        await user.click(screen.getByText("Ещё"));
        expect(onPageChange).toHaveBeenCalledWith(3);
        expect(screen.getByRole("link", { name: "Помощь" })).toBeVisible();
    });
});
