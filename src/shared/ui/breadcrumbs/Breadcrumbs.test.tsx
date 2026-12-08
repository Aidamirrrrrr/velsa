import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Breadcrumbs } from "./Breadcrumbs";

describe("Breadcrumbs", () => {
    it("показывает все уровни и помечает текущую страницу", () => {
        render(
            <Breadcrumbs
                items={[
                    { href: "/", label: "Главная" },
                    { href: "/catalog/mattresses", label: "Матрасы" },
                    { href: "/catalog/kids-mattresses", label: "Детские" },
                ]}
            />,
        );

        expect(screen.getByRole("navigation", { name: "Хлебные крошки" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Главная" })).toHaveAttribute("href", "/");
        expect(screen.getByRole("link", { name: "Детские" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        expect(screen.getByRole("link", { name: "Матрасы" })).not.toHaveAttribute("aria-current");
    });

    it("принимает собственное имя навигации", () => {
        render(<Breadcrumbs label="Путь" items={[{ href: "/", label: "Главная" }]} />);

        expect(screen.getByRole("navigation", { name: "Путь" })).toBeInTheDocument();
    });
});
