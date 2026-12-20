import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Accordion } from "./Accordion";

const items = [
    { id: "1", title: "Доставка", content: "Курьером", defaultOpen: true },
    { id: "2", title: "Возврат", content: "В течение 14 дней" },
];

describe("Accordion", () => {
    it("держит текст всех разделов в разметке", () => {
        render(<Accordion items={items} />);
        expect(screen.getByText("В течение 14 дней")).toBeInTheDocument();
        expect(screen.getByText("Доставка").closest("details")).toHaveAttribute("open");
        expect(screen.getByText("Возврат").closest("details")).not.toHaveAttribute("open");
    });

    it("раскрывается по клику на заголовок", async () => {
        const user = userEvent.setup();
        render(<Accordion items={items} />);
        await user.click(screen.getByText("Возврат"));
        expect(screen.getByText("Возврат").closest("details")).toHaveAttribute("open");
    });

    it("передаёт общий name для режима одного раздела", () => {
        render(<Accordion items={items} exclusiveName="faq" />);
        for (const details of document.querySelectorAll("details")) {
            expect(details).toHaveAttribute("name", "faq");
        }
    });

    it("в режиме одного раздела раскрывает только первый defaultOpen", () => {
        render(
            <Accordion
                exclusiveName="faq"
                items={[
                    { id: "1", title: "Первый", content: "a", defaultOpen: true },
                    { id: "2", title: "Второй", content: "b", defaultOpen: true },
                ]}
            />,
        );
        expect(screen.getByText("Первый").closest("details")).toHaveAttribute("open");
        expect(screen.getByText("Второй").closest("details")).not.toHaveAttribute("open");
    });
});
