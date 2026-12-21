import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { staffQueue } from "../api/repository";
import { filters } from "../model/filters";
import { Staff } from "./Staff";

vi.mock("@/shared/api/prisma", () => ({ prisma: {} }));
vi.mock("@/shared/api/customerSession", () => ({ sessionDigest: async () => "session" }));
vi.mock("../api/repository", () => ({ staffQueue: vi.fn() }));
vi.mock("../api/actions", () => ({ saveStaffRecord: vi.fn(), changeStatus: vi.fn() }));

it("показывает роль в сводке, открывает нужные события и обновляет отбор", async () => {
    const user = userEvent.setup();
    const query = {
        tab: "activity",
        entity: "order",
        page: "2",
        from: "2026-03-01",
        to: "2026-03-10",
    };
    const owner = { role: "owner", tag: "tag", more: false } as const;
    const event = { actorId: "staff-a", action: "order.status" };
    vi.mocked(staffQueue).mockResolvedValueOnce({
        ...owner,
        tab: "activity",
        filters: filters(query)!,
        rows: [
            { ...event, role: "manager", _count: { _all: 4 } },
            { ...event, role: "owner", _count: { _all: 1 } },
        ],
    });
    const view = render(await Staff({ query }));
    const [managerCard, ownerCard] = screen.getAllByRole("article");
    expect(managerCard).toHaveTextContent("Менеджер · ID сотрудника: staff-a");
    expect(ownerCard).toHaveTextContent("Владелец · ID сотрудника: staff-a");
    const role = () => screen.getByRole("combobox", { name: "Роль на момент действия" });
    await user.selectOptions(role(), "owner");
    expect(role()).toHaveValue("owner");
    const link = within(managerCard).getByRole("link", { name: "Показать события" });
    const params = Object.fromEntries(
        new URL(link.getAttribute("href")!, "https://example.test").searchParams,
    );
    expect(params).toEqual({
        ...query,
        tab: "events",
        page: "1",
        actor: "staff-a",
        actorRole: "manager",
        action: event.action,
    });
    vi.mocked(staffQueue).mockResolvedValueOnce({
        ...owner,
        tab: "events",
        filters: filters(params)!,
        rows: [],
    });
    view.rerender(await Staff({ query: params }));
    expect(role()).toHaveValue("manager");
    expect(screen.getByRole("status")).toHaveTextContent("По выбранным условиям записей нет.");
});
