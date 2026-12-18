import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveStaffRecord } from "../api/actions";
import { RecordEditor } from "./RecordEditor";

vi.mock("../api/actions", () => ({ saveStaffRecord: vi.fn() }));
afterEach(() => vi.resetAllMocks());

describe("Проверка действий сотрудника", () => {
    it("сохраняет введённую заметку после ошибки и передаёт серверу ID только своего заказа", async () => {
        const user = userEvent.setup();
        vi.mocked(saveStaffRecord)
            .mockResolvedValueOnce("unavailable")
            .mockResolvedValueOnce("saved");
        render(<RecordEditor tag="session" requestId="request" kind="note" id={42} />);
        const note = screen.getByLabelText("Внутренняя заметка");
        await user.type(note, "Проверить комплект");
        const button = screen.getByRole("button", { name: "Добавить заметку" });
        await user.click(button);
        expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось сохранить");
        expect(note).toHaveValue("Проверить комплект");
        await user.click(button);
        expect(await screen.findByRole("status")).toHaveTextContent("Заметка сохранена");
        expect(Object.fromEntries(vi.mocked(saveStaffRecord).mock.calls[1][1])).toEqual({
            sessionTag: "session",
            requestId: "request",
            op: "note",
            id: "42",
            content: "Проверить комплект",
        });
    });
    it("не публикует товар без явного подтверждения, при конфликте адреса позволяет внести исправления", async () => {
        const user = userEvent.setup();
        vi.mocked(saveStaffRecord).mockResolvedValueOnce("duplicate");
        render(
            <RecordEditor
                tag="s"
                requestId="id"
                kind="product"
                categories={[{ id: "m", name: "Матрасы" }]}
            />,
        );
        await user.type(screen.getByLabelText("Название товара"), "Модель");
        await user.type(screen.getByLabelText("Адрес товара"), "model");
        await user.selectOptions(screen.getByLabelText("Категория"), "m");
        await user.type(screen.getByLabelText("Общий остаток, шт."), "5");
        await user.type(screen.getByLabelText("Размеры и цены в рублях"), "80×190: 12000");
        const save = screen.getByRole("button", { name: "Опубликовать товар" });
        await user.click(save);
        expect(saveStaffRecord).not.toHaveBeenCalled();
        await user.click(screen.getByLabelText(/Данные проверены/));
        await user.click(save);
        expect(await screen.findByRole("alert")).toHaveTextContent("адрес товара уже используется");
        expect(screen.getByLabelText("Адрес товара")).toHaveValue("model");
    });
});
