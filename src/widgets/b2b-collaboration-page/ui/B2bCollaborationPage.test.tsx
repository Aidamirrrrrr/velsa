import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { B2bCollaborationPage } from "./B2bCollaborationPage";

const contacts = vi.hoisted(() => ({
    hasPhone: true,
    hasConfiguredPhone: false,
    phone: "+7 (900) 000-00-01",
    phoneHref: "tel:+79000000001",
    hasEmail: false,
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
            const { rerender } = render(<B2bCollaborationPage {...props} />);
            expect(screen.queryByRole("link", { name: contacts.phone })).not.toBeInTheDocument();

            contacts.hasConfiguredPhone = true;
            rerender(<B2bCollaborationPage {...props} />);
            expect(screen.getByRole("link", { name: contacts.phone })).toHaveAttribute(
                "href",
                contacts.phoneHref,
            );
        },
    );
});
