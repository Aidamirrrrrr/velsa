import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Tag } from "./Tag";

describe("Tag", () => {
    it("показывает статичную метку", () => {
        render(<Tag>Новинка</Tag>);
        expect(screen.getByText("Новинка")).toBeInTheDocument();
        expect(screen.queryByRole("button")).toBeNull();
    });

    it("делает ссылку", () => {
        render(<Tag href="/catalog">Каталог</Tag>);
        expect(screen.getByRole("link", { name: "Каталог" })).toHaveAttribute("href", "/catalog");
    });

    it("переключаемый тег отражает pressed и вызывает обработчик", async () => {
        const user = userEvent.setup();
        const onPress = vi.fn();
        render(
            <Tag pressed onPress={onPress}>
                Лён
            </Tag>,
        );
        const button = screen.getByRole("button", { name: "Лён" });
        expect(button).toHaveAttribute("aria-pressed", "true");
        await user.click(button);
        expect(onPress).toHaveBeenCalledOnce();
    });

    it("удаляемый тег даёт кнопку с именем «Удалить: метка»", async () => {
        const user = userEvent.setup();
        const onRemove = vi.fn();
        render(<Tag onRemove={onRemove}>Бежевый</Tag>);
        await user.click(screen.getByRole("button", { name: "Удалить: Бежевый" }));
        expect(onRemove).toHaveBeenCalledOnce();
    });

    it("даёт раздельный клавиатурный фокус выбору и удалению выбранного тега", async () => {
        const user = userEvent.setup();
        const onPress = vi.fn();
        const onRemove = vi.fn();
        render(
            <Tag pressed onPress={onPress} onRemove={onRemove}>
                Лён
            </Tag>,
        );

        const toggle = screen.getByRole("button", { name: "Лён", pressed: true });
        const remove = screen.getByRole("button", { name: "Удалить: Лён" });

        await user.tab();
        expect(toggle).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(onPress).toHaveBeenCalledOnce();
        expect(onRemove).not.toHaveBeenCalled();

        await user.tab();
        expect(remove).toHaveFocus();
        await user.keyboard(" ");
        expect(onRemove).toHaveBeenCalledOnce();
        expect(onPress).toHaveBeenCalledOnce();
    });

    it("недоступный тег не реагирует", async () => {
        const user = userEvent.setup();
        const onRemove = vi.fn();
        render(
            <Tag disabled onRemove={onRemove}>
                Серый
            </Tag>,
        );
        await user.click(screen.getByRole("button", { name: "Удалить: Серый" }));
        expect(onRemove).not.toHaveBeenCalled();
    });

    it("недоступная ссылка сообщает состояние и не ведёт никуда", () => {
        render(
            <Tag href="/catalog" disabled>
                Каталог
            </Tag>,
        );
        const link = screen.getByRole("link", { name: "Каталог" });
        expect(link).toHaveAttribute("aria-disabled", "true");
        expect(link).not.toHaveAttribute("href");
    });

    it("берёт имя кнопки удаления из label, если метка не строка", () => {
        render(
            <Tag label="Лён" onRemove={() => {}}>
                <b>Лён</b>
            </Tag>,
        );
        expect(screen.getByRole("button", { name: "Удалить: Лён" })).toBeInTheDocument();
    });
});
