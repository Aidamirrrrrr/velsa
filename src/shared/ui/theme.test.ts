import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const themeCss = readFileSync(resolve(process.cwd(), "src/shared/ui/tokens.css"), "utf8");
const globalCss = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

describe("Токены темы из Figma", () => {
    it("содержит отдельную CSS-переменную для каждого цветового стиля", () => {
        const colorTokens = themeCss.match(/^\s+--color-[a-z0-9-]+:\s*#[0-9A-Fa-f]{6};$/gm);

        expect(colorTokens).toHaveLength(83);
        expect(themeCss).toMatch(/--color-neutral-main-50: #f6f6f6;/i);
        expect(themeCss).toMatch(/--color-primary-main-500: #ae0000;/i);
    });

    it("содержит все типографические стили с метриками", () => {
        const textTokens = themeCss
            .match(/^\s+--text-[a-z0-9-]+:\s*[0-9.]+px;$/gm)
            ?.filter((token) => !token.includes("--line-height"));

        expect(textTokens).toHaveLength(61);
        expect(themeCss).toContain("--font-inter:");
        expect(themeCss).toContain("--font-onest:");
    });

    it("хранит трекинг в единицах, допустимых CSS-свойством letter-spacing", () => {
        const letterSpacingTokens = themeCss.match(
            /^\s+--text-[a-z0-9-]+--letter-spacing:\s*[^;]+;$/gm,
        );

        expect(letterSpacingTokens).toHaveLength(61);
        expect(themeCss).toContain("--text-heading-h1-medium--letter-spacing: 0.01em;");
        expect(letterSpacingTokens?.some((token) => token.endsWith("%;"))).toBe(false);
    });

    it("подключает токены Figma к глобальным стилям приложения", () => {
        expect(themeCss).toContain(":root {");
        expect(globalCss).toContain('@import "../shared/ui/tokens.css";');
    });
});
