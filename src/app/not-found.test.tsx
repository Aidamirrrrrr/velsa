import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import NotFound, { metadata } from "./not-found";

describe("страница 404", () => {
    it("предлагает главную страницу и каталог", () => {
        render(<NotFound />);

        expect(
            screen.getByRole("heading", { level: 1, name: /страница не найдена/i }),
        ).toBeVisible();
        expect(screen.getByRole("link", { name: /главную/i })).toHaveAttribute("href", "/");
        expect(screen.getByRole("link", { name: /каталог/i })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
    });

    it("задаёт заголовок страницы в metadata", () => {
        expect(metadata.title).toBe("Страница не найдена");
    });
});
