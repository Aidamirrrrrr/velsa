import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Icon } from "./Icon";
import { iconRegistry } from "./registry";

describe("Иконка", () => {
    it("отображает вектор из каталога в поддерживаемом размере", () => {
        const { container } = render(<Icon name="action-search" size={32} />);
        expect(container.querySelector("img")).toHaveAttribute("width", "32");
        expect(container.querySelector("img")).toHaveAttribute("aria-hidden", "true");
    });

    it("хранит все зарегистрированные векторы как локальные SVG", () => {
        expect(Object.keys(iconRegistry)).toHaveLength(270);
        for (const icon of Object.values(iconRegistry)) {
            expect(existsSync(resolve(process.cwd(), "public", icon.src.slice(1)))).toBe(true);
        }
    });

    it("добавляет доступное имя, если иконка передаёт смысл", () => {
        render(<Icon name="action-search" size={24} label="Поиск" />);
        expect(screen.getByRole("img", { name: "Поиск" })).toBeInTheDocument();
    });
});
