import { describe, expect, it } from "vitest";

import { INDEXABLE_PAGES } from "./indexablePages";

describe("INDEXABLE_PAGES", () => {
    it("includes the B2B pages in sitemap and llms content", () => {
        expect(INDEXABLE_PAGES).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    path: "/partners",
                    title: "Партнерам",
                    description: expect.stringContaining("Оптов"),
                }),
                expect.objectContaining({
                    path: "/designers",
                    title: "Дизайнерам",
                    description: expect.stringContaining("дизайнер"),
                }),
            ]),
        );
    });
});
