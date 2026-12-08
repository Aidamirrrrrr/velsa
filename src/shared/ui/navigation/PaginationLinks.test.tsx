import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PaginationLinks } from "./PaginationLinks";

const getHref = (page: number) => `/catalog/mattresses?page=${page}`;

describe("PaginationLinks", () => {
    it("не показывается для одной страницы", () => {
        const { container } = render(<PaginationLinks page={1} pageCount={1} getHref={getHref} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("выделяет текущую страницу и ведёт на соседние", () => {
        render(<PaginationLinks page={2} pageCount={3} getHref={getHref} />);

        const current = screen.getByRole("link", { name: "2" });
        expect(current).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "Предыдущая страница" })).toHaveAttribute(
            "href",
            "/catalog/mattresses?page=1",
        );
        expect(screen.getByRole("link", { name: "Следующая страница" })).toHaveAttribute(
            "href",
            "/catalog/mattresses?page=3",
        );
    });

    it("сжимает длинный список страниц", () => {
        render(<PaginationLinks page={6} pageCount={12} getHref={getHref} />);

        expect(screen.getByRole("link", { name: "1" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "12" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "2" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "3" })).not.toBeInTheDocument();
        expect(screen.getAllByText("…")).toHaveLength(2);
    });

    it("прячет ссылку назад на первой странице", () => {
        render(<PaginationLinks page={1} pageCount={2} getHref={getHref} />);

        expect(screen.queryByRole("link", { name: "Предыдущая страница" })).not.toBeInTheDocument();
    });
});
