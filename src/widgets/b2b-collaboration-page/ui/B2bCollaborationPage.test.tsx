import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { B2bCollaborationPage } from "./B2bCollaborationPage";

const contacts = vi.hoisted(() => ({
    hasPhone: true,
    hasConfiguredPhone: false,
    phone: "+7 (900) 000-00-01",
    phoneHref: "tel:+79000000001",
    hasEmail: false,
    email: "hello@example.org",
    emailHref: "mailto:hello@example.org",
}));

vi.mock("@/shared/config", async (original) => ({
    ...(await original<typeof import("@/shared/config")>()),
    contacts,
}));

describe("Контакты B2B", () => {
    it.each(["/partners", "/designers"] as const)(
        "на %s показывает только подтверждённый телефон даже при отсутствии почты",
        (path) => {
            const props = {
                path,
                breadcrumb: "Сотрудничество",
                heading: "Сотрудничество",
                sectionHeading: "Условия",
                paragraphs: [],
            };
            contacts.hasConfiguredPhone = false;
            contacts.hasEmail = false;
            const { rerender } = render(<B2bCollaborationPage {...props} />);
            expect(screen.queryByRole("link", { name: contacts.phone })).not.toBeInTheDocument();
            const request = within(screen.getByRole("region", { name: /Оставьте заявку/ }));
            expect(request.queryByRole("link", { name: "Позвонить" })).not.toBeInTheDocument();
            expect(request.getByRole("button", { name: "Отправить запрос" })).toBeVisible();

            contacts.hasConfiguredPhone = true;
            rerender(<B2bCollaborationPage {...props} />);
            const contactBlock =
                path === "/partners"
                    ? screen.getByRole("heading", { name: "Этап 1" }).closest("li")!
                    : screen.getByRole("complementary");
            expect(
                within(contactBlock).getByRole("link", { name: contacts.phone }),
            ).toHaveAttribute("href", contacts.phoneHref);
            expect(request.getByRole("link", { name: "Позвонить" })).toHaveAttribute(
                "href",
                contacts.phoneHref,
            );

            contacts.hasEmail = true;
            rerender(<B2bCollaborationPage {...props} />);
            expect(request.getByRole("link", { name: "Позвонить" })).toBeVisible();
            expect(
                request.queryByRole("link", { name: "Написать письмо" }),
            ).not.toBeInTheDocument();

            contacts.hasConfiguredPhone = false;
            rerender(<B2bCollaborationPage {...props} />);
            expect(request.getByRole("link", { name: "Написать письмо" })).toHaveAttribute(
                "href",
                contacts.emailHref,
            );
        },
    );
});
