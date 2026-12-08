import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Select, TextArea, TextField } from "./Fields";

describe("Поля формы", () => {
    it("связывает подпись, описание и ошибку с текстовым полем", () => {
        render(
            <TextField label="Имя" description="Как к вам обращаться" error="Обязательное поле" />,
        );
        const input = screen.getByRole("textbox", { name: "Имя" });
        expect(input).toHaveAccessibleDescription("Как к вам обращаться Обязательное поле");
        expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it("поддерживает многострочный ввод и выбор значения", async () => {
        const user = userEvent.setup();
        render(
            <>
                <TextArea label="Комментарий" />
                <Select label="Размер" options={[{ value: "small", label: "Маленький" }]} />
            </>,
        );
        await user.type(screen.getByRole("textbox", { name: "Комментарий" }), "Тест");
        await user.selectOptions(screen.getByRole("combobox", { name: "Размер" }), "small");
        expect(screen.getByRole("textbox", { name: "Комментарий" })).toHaveValue("Тест");
        expect(screen.getByRole("combobox", { name: "Размер" })).toHaveValue("small");
    });

    it("объявляет состояния загрузки и успешной проверки", () => {
        render(
            <>
                <TextField label="Почта" loading />
                <TextField label="Телефон" success="Номер подтверждён" />
            </>,
        );
        expect(screen.getByRole("textbox", { name: "Почта" })).toHaveAttribute("aria-busy", "true");
        expect(screen.getByText("Номер подтверждён")).toHaveAttribute("role", "status");
    });
});
