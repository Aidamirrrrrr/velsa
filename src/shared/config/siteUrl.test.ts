// @vitest-environment node
import { describe, expect, it } from "vitest";

import { DEFAULT_SITE_URL, resolveSiteUrl } from "./siteUrl";

describe("resolveSiteUrl", () => {
    it.each([undefined, "", "   "])("без значения (%o) возвращает адрес для разработки", (raw) => {
        expect(resolveSiteUrl(raw)).toBe(DEFAULT_SITE_URL);
    });

    it.each([
        ["https://velsa.ru", "https://velsa.ru"],
        ["https://velsa.ru/", "https://velsa.ru"],
        ["  https://Velsa.RU  ", "https://velsa.ru"],
        ["http://localhost:3000", "http://localhost:3000"],
    ])("нормализует %s", (raw, expected) => {
        expect(resolveSiteUrl(raw)).toBe(expected);
    });

    it.each(["velsa.ru", "ftp://velsa.ru", "https://velsa.ru/shop", "https://velsa.ru/?a=1"])(
        "отклоняет %s с именем переменной в сообщении",
        (raw) => {
            expect(() => resolveSiteUrl(raw)).toThrow(/NEXT_PUBLIC_SITE_URL/);
        },
    );
});
