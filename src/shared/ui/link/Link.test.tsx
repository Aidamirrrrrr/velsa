import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Link } from "./Link";

describe("Ссылка", () => {
    it("сохраняет семантику ссылки и поддерживает варианты оформления", () => {
        render(
            <Link href="/catalog" variant="secondary" size="small">
                Каталог
            </Link>,
        );
        expect(screen.getByRole("link", { name: "Каталог" })).toHaveAttribute("href", "/catalog");
        expect(screen.getByRole("link", { name: "Каталог" })).toHaveAttribute(
            "data-variant",
            "secondary",
        );
        expect(screen.getByRole("link", { name: "Каталог" })).toHaveAttribute("data-size", "small");
    });
});
