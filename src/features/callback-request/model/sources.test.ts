import { describe, expect, it } from "vitest";

import { resolveCallbackSource } from "./sources";

describe("resolveCallbackSource", () => {
    it("принимает известные источники", () => {
        expect(resolveCallbackSource("home")).toBe("home");
        expect(resolveCallbackSource("catalog-category")).toBe("catalog-category");
        expect(resolveCallbackSource("product")).toBe("product");
    });

    it("заменяет неизвестный источник безопасным значением", () => {
        expect(resolveCallbackSource("newsletter")).toBe("catalog-category");
    });

    it("возвращает источник по умолчанию для пустого значения", () => {
        expect(resolveCallbackSource(null)).toBe("catalog-category");
        expect(resolveCallbackSource("")).toBe("catalog-category");
    });
});
