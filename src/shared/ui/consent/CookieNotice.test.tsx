import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { CookieNotice } from "./CookieNotice";
describe("Уведомление о локальных данных", () => {
    it("можно закрыть клавиатурой, новая редакция показывается заново", async () => {
        localStorage.clear();
        const user = userEvent.setup();
        const view = render(<CookieNotice version="first" />);
        expect(screen.getByRole("link", { name: "Подробнее" })).toHaveAttribute(
            "href",
            "/legal#cookies",
        );
        screen.getByRole("button", { name: "Понятно" }).focus();
        await user.keyboard("{Enter}");
        expect(screen.queryByRole("complementary")).toBeNull();
        expect(localStorage.getItem("velsa-cookie-notice")).toBe("first");
        view.rerender(<CookieNotice version="next" />);
        expect(screen.getByRole("complementary")).toBeVisible();
    });
});
