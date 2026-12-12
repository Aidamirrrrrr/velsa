import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { CatalogPageData } from "../api/catalog";
import { CatalogCategoryPage } from "./CatalogCategoryPage";

vi.mock("@/features/callback-request", () => ({
    CallbackForm: () => <div data-testid="callback-form" />,
}));

function makeData(overrides: Partial<CatalogPageData> = {}): CatalogPageData {
    return {
        category: {
            id: "cat-1",
            slug: "mattresses",
            name: "Матрасы",
            description: "Пружинные и беспружинные матрасы Velsa.",
            seoTitle: "Матрасы — купить в Velsa",
            seoDescription: "Каталог матрасов Velsa.",
        },
        rootSlug: "mattresses",
        breadcrumbs: [
            { href: "/", label: "Главная" },
            { href: "/catalog/mattresses", label: "Матрасы" },
        ],
        tabs: [
            { href: "/catalog/mattresses", label: "Все", current: true },
            { href: "/catalog/kids-mattresses", label: "Детские", current: false },
        ],
        products: [
            {
                id: "product-1",
                slug: "velsa-classic",
                href: "/product/velsa-classic",
                name: "Вельса Классик",
                image: { src: "/images/catalog/mattress.jpg", alt: "Матрас Вельса" },
                availability: "in_stock",
                characteristics: [],
                sizes: [{ value: "160×200", label: "160×200", price: 32540 }],
                priceBySize: { "160×200": 32540 },
            },
        ],
        total: 1,
        page: 1,
        pageCount: 1,
        sort: "popular",
        filters: { minPrice: undefined, maxPrice: undefined, firmness: [], size: [] },
        facets: { firmness: ["Мягкая", "Средняя"], size: ["90x200", "160×200"] },
        ...overrides,
    };
}

describe("CatalogCategoryPage", () => {
    it("по умолчанию скрывает фильтры и позволяет перейти в открытую форму клавишей Tab", async () => {
        const user = userEvent.setup();
        render(<CatalogCategoryPage data={makeData()} />);

        const filters = screen.getByText("Все фильтры").closest("summary")!;
        const form = screen.getByRole("form", { name: "Фильтры каталога" });
        expect(filters).toHaveAccessibleName("Все фильтры");
        expect(form).not.toBeVisible();
        await user.click(filters);
        expect(form).toBeVisible();
        await user.tab();
        expect(screen.getByLabelText("Минимальная цена")).toHaveFocus();
    });

    it("показывает заголовок, табы, товары и SEO-блок", () => {
        render(<CatalogCategoryPage data={makeData()} />);

        expect(screen.getByRole("heading", { level: 1, name: "Матрасы" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Все" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "Вельса Классик" })).toHaveAttribute(
            "href",
            "/product/velsa-classic",
        );
        expect(screen.getByRole("heading", { name: "Типы матрасов Velsa" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Есть вопросы?" })).toBeInTheDocument();
        expect(screen.getByTestId("callback-form")).toBeInTheDocument();
    });

    it("передаёт сортировку и страницу в ссылки пагинации", () => {
        render(<CatalogCategoryPage data={makeData({ total: 25, page: 1, pageCount: 3 })} />);

        expect(screen.getByRole("link", { name: "2" })).toHaveAttribute(
            "href",
            "/catalog/mattresses?page=2",
        );
    });

    it("сохраняет сортировку в ссылках сортировки", () => {
        render(
            <CatalogCategoryPage data={makeData({ sort: "price-asc", total: 25, pageCount: 3 })} />,
        );

        const active = screen.getByRole("link", { name: "Сначала дешевле" });
        expect(active).toHaveAttribute("aria-current", "true");
        expect(screen.getByRole("link", { name: "Сначала дороже" })).toHaveAttribute(
            "href",
            "/catalog/mattresses?sort=price-desc",
        );
    });

    it("рендерит выбранные фильтры в доступной GET-форме", () => {
        render(
            <CatalogCategoryPage
                data={makeData({
                    filters: {
                        minPrice: 20000,
                        maxPrice: 50000,
                        firmness: ["Средняя"],
                        size: ["160×200"],
                    },
                })}
            />,
        );

        const form = screen.getByRole("form", { name: "Фильтры каталога" });
        expect(form).toHaveAttribute("method", "get");
        expect(screen.getByLabelText("Минимальная цена")).toHaveValue(20000);
        expect(screen.getByLabelText("Максимальная цена")).toHaveValue(50000);
        expect(screen.getByRole("checkbox", { name: "Средняя" })).toBeChecked();
        expect(screen.getByRole("checkbox", { name: "160×200" })).toBeChecked();
        expect(screen.getByRole("button", { name: "Применить фильтры" })).toBeInTheDocument();
    });

    it("показывает пустое состояние без товаров", () => {
        render(<CatalogCategoryPage data={makeData({ products: [], total: 0 })} />);

        expect(
            screen.getByRole("heading", { level: 2, name: /пока нет товаров/ }),
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Смотреть матрасы" })).toHaveAttribute(
            "href",
            "/catalog/mattresses",
        );
        expect(screen.queryByRole("navigation", { name: "Страницы" })).not.toBeInTheDocument();
    });

    it("встраивает структурированные данные", () => {
        const { container } = render(<CatalogCategoryPage data={makeData()} />);
        const script = container.querySelector('script[type="application/ld+json"]');

        expect(script).not.toBeNull();
        expect(script?.textContent).toContain('"BreadcrumbList"');
        expect(script?.textContent).toContain('"CollectionPage"');
    });
});
