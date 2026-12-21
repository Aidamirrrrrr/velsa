import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ImageGallery } from "@/shared/ui";

const main = { src: "/images/catalog/mattress.jpg", alt: "Матрас" };
const side = { src: "/images/catalog/mattress-side.jpg", alt: "Матрас" };

describe("ImageGallery", () => {
    it("применяет переданный класс компоновки к корню галереи", () => {
        render(<ImageGallery images={[main, side]} className="example-gallery-layout" />);
        const media = screen.getByRole("group", { name: "Основное изображение: Матрас" });
        expect(media.parentElement).toHaveClass("example-gallery-layout");
    });

    it("не показывает пустую навигацию без дополнительных изображений", () => {
        const { rerender } = render(<ImageGallery images={[]} />);
        expect(screen.queryByRole("img")).not.toBeInTheDocument();

        rerender(<ImageGallery images={[main]} />);
        expect(screen.getByRole("img", { name: "Матрас" })).toBeInTheDocument();
        expect(screen.queryByRole("group", { name: "Выбор изображения" })).not.toBeInTheDocument();
    });

    it("различает кнопки с одинаковым описанием и выбирает одну фотографию", () => {
        const { rerender } = render(<ImageGallery images={[main, side]} />);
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

        rerender(<ImageGallery images={[main]} />);
        expect(screen.queryByRole("group", { name: "Выбор изображения" })).not.toBeInTheDocument();
        expect(decodeURIComponent(screen.getByRole("img").getAttribute("src") ?? "")).toContain(
            main.src,
        );
    });

    it("переключает кадры Enter и пробелом, не теряя фокус", async () => {
        const user = userEvent.setup();
        render(<ImageGallery images={[main, { ...side, alt: "Вид сбоку" }]} />);
        const navigation = screen.getByRole("group", { name: "Выбор изображения" });
        const first = within(navigation).getByRole("button", {
            name: "Показать изображение 1 из 2: Матрас",
        });
        const second = within(navigation).getByRole("button", {
            name: "Показать изображение 2 из 2: Вид сбоку",
        });

        await user.tab();
        expect(first).toHaveFocus();
        await user.tab();
        expect(second).toHaveFocus();
        await user.keyboard("{Enter}");
        expect(second).toHaveAttribute("aria-pressed", "true");
        expect(second).toHaveFocus();
        expect(
            screen.getByRole("group", { name: "Основное изображение: Вид сбоку" }),
        ).toBeInTheDocument();

        await user.tab({ shift: true });
        await user.keyboard(" ");
        expect(first).toHaveAttribute("aria-pressed", "true");
        expect(first).toHaveFocus();
        expect(second).toHaveAttribute("aria-pressed", "false");
    });
});
