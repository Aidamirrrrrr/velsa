import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductGallery } from "./ProductGallery";

const main = { src: "/images/catalog/mattress.jpg", alt: "Матрас" };
const side = { src: "/images/catalog/mattress-side.jpg", alt: "Матрас" };

describe("ProductGallery", () => {
    it("не показывает пустую навигацию без дополнительных изображений", () => {
        const { rerender } = render(<ProductGallery images={[]} />);
        expect(screen.queryByRole("img")).not.toBeInTheDocument();

        rerender(<ProductGallery images={[main]} />);
        expect(screen.getByRole("img", { name: "Матрас" })).toBeInTheDocument();
        expect(screen.queryByRole("group", { name: "Выбор изображения" })).not.toBeInTheDocument();
    });

    it("различает кнопки с одинаковым описанием и выбирает одну фотографию", () => {
        const { rerender } = render(<ProductGallery images={[main, side]} />);
        const nav = screen.getByRole("group", { name: "Выбор изображения" });
        const first = within(nav).getByRole("button", {
            name: "Показать изображение 1 из 2: Матрас",
        });
        const second = within(nav).getByRole("button", {
            name: "Показать изображение 2 из 2: Матрас",
        });
        expect(first).toHaveAttribute("aria-pressed", "true");
        fireEvent.click(second);
        expect(first).toHaveAttribute("aria-pressed", "false");
        expect(second).toHaveAttribute("aria-pressed", "true");
        const media = screen.getByRole("group", { name: "Основное изображение: Матрас" });
        expect(
            decodeURIComponent(within(media).getByRole("img").getAttribute("src") ?? ""),
        ).toContain(side.src);

        rerender(<ProductGallery images={[main]} />);
        expect(screen.queryByRole("group", { name: "Выбор изображения" })).not.toBeInTheDocument();
        expect(decodeURIComponent(screen.getByRole("img").getAttribute("src") ?? "")).toContain(
            main.src,
        );
    });
});
