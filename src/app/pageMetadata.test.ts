// @vitest-environment node
import { describe, expect, it } from "vitest";

import { INDEXABLE_PAGES } from "@/shared/config";

/** Страницы реестра с собственным модулем метаданных на уровне `src/app`. */
const modules: Record<string, () => Promise<{ metadata: import("next").Metadata }>> = {
    "/": () => import("./page"),
    "/about": () => import("./about/page"),
    "/delivery": () => import("./delivery/page"),
    "/warranty": () => import("./warranty/page"),
    "/partners": () => import("./partners/page"),
    "/designers": () => import("./designers/page"),
};

describe("метаданные индексируемых страниц", () => {
    for (const page of INDEXABLE_PAGES.filter((item) => modules[item.path])) {
        it(`${page.path}: canonical и Open Graph совпадают`, async () => {
            const { metadata } = await modules[page.path]();
            expect(metadata.alternates?.canonical).toBe(page.path);
            expect(metadata.openGraph).toMatchObject({ url: page.path });
        });
    }

    it("не оставляет в реестре страниц без проверки метаданных", () => {
        const unchecked = INDEXABLE_PAGES.filter(
            (item) => !modules[item.path] && !item.path.startsWith("/catalog/"),
        );
        expect(unchecked.map((item) => item.path)).toEqual([]);
    });
});
