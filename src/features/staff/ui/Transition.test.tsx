import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { changeStatus } from "../api/actions";
import { Transition } from "./Transition";

vi.mock("../api/actions", () => ({ changeStatus: vi.fn() }));

it("не позволяет подтвердить заказ до готовности диалога, открытие не изменяет заказ", async () => {
    const control = <Transition tag="session" entity="order" status="new" id="42" />;
    const server = document.createElement("div");
    server.innerHTML = renderToString(control);
    const buttons = server.querySelectorAll("button");
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) expect(button).toBeDisabled();
    render(control);
    const user = userEvent.setup();
    const confirm = screen.getByRole("button", { name: "Подтвердить заказ" });
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(await screen.findByRole("dialog", { name: "Изменить статус?" })).toBeVisible();
    expect(changeStatus).not.toHaveBeenCalled();
});
