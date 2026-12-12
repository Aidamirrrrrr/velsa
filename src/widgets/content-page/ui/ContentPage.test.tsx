import { render, screen, within } from "@testing-library/react";
import { afterAll, describe, expect, it, vi } from "vitest";

import { buildBreadcrumbJsonLd, serializeJsonLd } from "../lib/jsonLd";
import { ContentPage } from "./ContentPage";

// SITE_URL вычисляется при импорте компонента.
vi.hoisted(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
});

afterAll(() => {
    vi.unstubAllEnvs();
});

const sections = [
    {
        title: "Запрещается:",
        blocks: [
            { type: "paragraph" as const, text: "Вступление." },
            { type: "list" as const, items: ["Прыгать по матрасу.", "Сгибать матрас."] },
        ],
    },
];

describe("Шаблон текстовой страницы", () => {
    it("рендерит крошки, h1 и разделы с абзацами и списками", () => {
        render(<ContentPage title="Гарантия" path="/warranty" sections={sections} />);

        const nav = screen.getByRole("navigation", { name: "Хлебные крошки" });
        expect(within(nav).getByRole("link", { name: "Главная" })).toHaveAttribute("href", "/");
        expect(within(nav).getByRole("link", { name: "Гарантия" })).toHaveAttribute(
            "aria-current",
            "page",
        );
        expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Гарантия");

        const section = screen.getByRole("heading", { level: 2, name: "Запрещается:" })
            .parentElement as HTMLElement;
        expect(within(section).getByText("Вступление.")).toBeInTheDocument();
        expect(within(section).getAllByRole("listitem")).toHaveLength(2);
    });

    it("рендерит нумерованный список как ol", () => {
        render(
            <ContentPage
                title="Доставка и оплата"
                path="/delivery"
                sections={[
                    {
                        title: "Как совершить покупку?",
                        blocks: [
                            { type: "ordered-list", items: ["Выбираете товар.", "Ждёте звонка."] },
                        ],
                    },
                ]}
            />,
        );

        const section = screen.getByRole("heading", { level: 2, name: "Как совершить покупку?" })
            .parentElement as HTMLElement;
        const list = within(section).getByRole("list");
        expect(list.tagName).toBe("OL");
        expect(
            within(list)
                .getAllByRole("listitem")
                .map((item) => item.textContent),
        ).toEqual(["Выбираете товар.", "Ждёте звонка."]);
    });

    it("выводит JSON-LD BreadcrumbList с абсолютными адресами", () => {
        const { container } = render(
            <ContentPage title="Гарантия" path="/warranty" sections={sections} />,
        );

        const script = container.querySelector('script[type="application/ld+json"]');
        const data = JSON.parse(script?.textContent ?? "{}");
        expect(data["@type"]).toBe("BreadcrumbList");
        expect(data.itemListElement).toEqual([
            { "@type": "ListItem", position: 1, name: "Главная", item: "http://localhost:3000/" },
            {
                "@type": "ListItem",
                position: 2,
                name: "Гарантия",
                item: "http://localhost:3000/warranty",
            },
        ]);
    });

    it("экранирует < в JSON-LD, чтобы текст не закрыл тег script", () => {
        const json = serializeJsonLd(
            buildBreadcrumbJsonLd([{ href: "/", label: "</script><b>x</b>" }]),
        );

        expect(json).not.toContain("</script>");
        expect(JSON.parse(json).itemListElement[0].name).toBe("</script><b>x</b>");
    });
});
