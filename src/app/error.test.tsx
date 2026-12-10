import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ErrorPage from "./error";

describe("корневая граница ошибок", () => {
    it("не раскрывает исключение и предлагает повторить загрузку", async () => {
        const user = userEvent.setup();
        const retry = vi.fn();
        render(
            <ErrorPage
                error={new Error("SELECT secret FROM credentials; stack trace")}
                retry={retry}
            />,
        );

        expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
        expect(screen.queryByText(/SELECT|secret|stack trace/i)).not.toBeInTheDocument();
        const retryButton = screen.getByRole("button", { name: /повторить/i });
        await user.tab();
        expect(retryButton).toHaveFocus();
        await user.keyboard("{Enter}");

        expect(retry).toHaveBeenCalledOnce();
    });

    it("запрещает индексацию", () => {
        render(<ErrorPage error={new Error("private detail")} retry={vi.fn()} />);

        expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
            "content",
            "noindex, nofollow",
        );
    });
});
