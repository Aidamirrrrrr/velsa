import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Checkbox, Radio, Toggle } from "./Controls";

describe("Базовые элементы управления", () => {
    it("показывает выбранное состояние и доступные подписи", async () => {
        const user = userEvent.setup();
        render(
            <>
                <Checkbox label="Согласен" />
                <Radio name="delivery" label="Курьер" />
                <Toggle label="Уведомления" />
            </>,
        );
        await user.click(screen.getByRole("checkbox", { name: "Согласен" }));
        await user.click(screen.getByRole("radio", { name: "Курьер" }));
        await user.click(screen.getByRole("switch", { name: "Уведомления" }));
        expect(screen.getByRole("checkbox", { name: "Согласен" })).toBeChecked();
        expect(screen.getByRole("radio", { name: "Курьер" })).toBeChecked();
        expect(screen.getByRole("switch", { name: "Уведомления" })).toBeChecked();
    });
});
