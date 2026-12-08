import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo } from "./Logo";

describe("Логотип", () => {
    it("декоративен по умолчанию и скрыт от озвучки", () => {
        const { container } = render(<Logo />);
        const svg = container.querySelector("svg");

        expect(svg).toHaveAttribute("aria-hidden", "true");
        expect(svg).toBeInTheDocument();
    });

    it("получает доступное имя, когда передан label", () => {
        render(<Logo label="Velsa" />);

        expect(screen.getByRole("img", { name: "Velsa" })).toBeInTheDocument();
    });
});
