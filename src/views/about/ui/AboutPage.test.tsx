import { render, screen, within } from "@testing-library/react";
import { afterAll, describe, expect, it, vi } from "vitest";

import { AboutPage } from "./AboutPage";

// SITE_URL вычисляется при импорте компонента.
vi.hoisted(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://VELSA.test:8443/");
});

afterAll(() => {
    vi.unstubAllEnvs();
});

describe("Страница «О компании»", () => {
    it("рендерит единственный h1, крошки и смысловые разделы", () => {
        render(<AboutPage />);

        const headings = screen.getAllByRole("heading", { level: 1 });
        expect(headings).toHaveLength(1);
        expect(headings[0]).toHaveTextContent("Наша цель — помочь каждому клиенту");

        const nav = screen.getByRole("navigation", { name: "Хлебные крошки" });
        expect(within(nav).getByRole("link", { name: "Главная" })).toHaveAttribute("href", "/");
        expect(within(nav).getByRole("link", { name: "О компании" })).toHaveAttribute(
            "aria-current",
            "page",
        );

        for (const name of [
            "Производство матрасов Velsa",
            "Подтверждение качества продукции",
            "Презентационное видео о фабрике Velsa",
            "Как к нам проехать",
            "Контакты",
        ]) {
            expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
        }
    });

    it("показывает адрес, режим работы и контакты отделов", () => {
        render(<AboutPage />);

        expect(
            screen.getByText(
                "Россия, 352290, Краснодарский край, станица Отрадная, ул. Октябрьская, дом 66",
            ),
        ).toBeInTheDocument();
        expect(screen.getByText("Выходные: суббота и воскресенье.")).toBeInTheDocument();

        expect(screen.getAllByRole("heading", { level: 3, name: "Отдел продаж" })).toHaveLength(1);
        expect(screen.getAllByRole("heading", { level: 3, name: "Дизайнерам" })).toHaveLength(1);
        expect(screen.getAllByRole("link", { name: "8 800 000-00-00" })[0]).toHaveAttribute(
            "href",
            "tel:+78000000000",
        );
        expect(screen.getAllByRole("link", { name: "velsa-matrases@mail.ru" })[0]).toHaveAttribute(
            "href",
            "mailto:velsa-matrases@mail.ru",
        );
    });

    it("показывает подсказку о сертификатах в раскрывающемся блоке", () => {
        render(<AboutPage />);

        const summary = screen.getByText("Смотреть сертификаты").closest("summary");
        expect(summary).not.toBeNull();
        expect(summary).toHaveTextContent("Смотреть сертификаты");
        expect(screen.getByText(/Сертификаты соответствия на матрасы/)).toBeInTheDocument();
    });

    it("выводит изображения с содержательным описанием", () => {
        render(<AboutPage />);

        expect(screen.getByAltText(/Стенд Velsa с матрасами/)).toBeInTheDocument();
        expect(screen.getByAltText(/Кадр из презентационного видео/)).toBeInTheDocument();
    });

    it("выводит JSON-LD BreadcrumbList с абсолютным адресом страницы", () => {
        const { container } = render(<AboutPage />);

        const script = container.querySelector('script[type="application/ld+json"]');
        const data = JSON.parse(script?.textContent ?? "{}");

        expect(data["@type"]).toBe("BreadcrumbList");
        expect(data.itemListElement).toEqual([
            { "@type": "ListItem", position: 1, name: "Главная", item: "https://velsa.test:8443/" },
            {
                "@type": "ListItem",
                position: 2,
                name: "О компании",
                item: "https://velsa.test:8443/about",
            },
        ]);
    });
});
