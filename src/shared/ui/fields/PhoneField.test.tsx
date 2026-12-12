import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { PhoneField } from "./PhoneField";

it("форматирует вставленный номер и не исправляет неполный ввод за пользователя", async () => {
    const user = userEvent.setup();
    render(<PhoneField label="Телефон" name="phone" />);
    const input = screen.getByRole("textbox", { name: "Телефон" });
    await user.click(input);
    await user.paste("89001234567");
    await user.tab();
    expect(input).toHaveValue("+7 (900) 123-45-67");
    await user.clear(input);
    await user.type(input, "123");
    await user.tab();
    expect(input).toHaveValue("123");
});
