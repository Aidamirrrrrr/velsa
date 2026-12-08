import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./Button";

describe("Кнопка", () => {
    it("поддерживает варианты оформления и семантику нативной кнопки", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <Button variant="secondary" size="small" onClick={onClick}>
                В корзину
            </Button>,
        );
        const button = screen.getByRole("button", { name: "В корзину" });

        expect(button).toHaveAttribute("data-variant", "secondary");
        expect(button).toHaveAttribute("data-size", "small");
        await user.click(button);
        expect(onClick).toHaveBeenCalledOnce();
    });

    it("поддерживает доступную кнопку только с иконкой и состояние disabled", () => {
        render(
            <Button iconOnly aria-label="Закрыть" disabled>
                ×
            </Button>,
        );
        expect(screen.getByRole("button", { name: "Закрыть" })).toBeDisabled();
    });
});
