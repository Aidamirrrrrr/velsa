import { describe, expect, it } from "vitest";

import { isDocumentationOnlyChange, shouldRunFullCI } from "./change-scope.mjs";

describe("классификация изменённых файлов CI", () => {
    it("разрешает быстрые проверки только для явных документационных путей", () => {
        expect(
            isDocumentationOnlyChange([
                "README.md",
                "docs/architecture.md",
                ".agents/skills/openspec/SKILL.md",
                "openspec/changes/archive/example/proposal.md",
                "openspec/changes/archive/example/.openspec.yaml",
                ".github/ISSUE_TEMPLATE/bug.md",
                ".github/PULL_REQUEST_TEMPLATE.md",
            ]),
        ).toBe(true);
    });

    it.each([
        ["src/app/page.tsx"],
        ["tests/e2e/home.spec.ts"],
        ["package.json"],
        ["package-lock.json"],
        ["prisma/schema.prisma"],
        [".github/workflows/ci.yml"],
        ["src/content/draft.md"],
        ["unknown/new-format.data"],
    ])("требует полный CI для пути вне allowlist: %s", (...paths) => {
        expect(isDocumentationOnlyChange(paths)).toBe(false);
    });

    it("считает пустой список неопределённым и требует полный CI", () => {
        expect(isDocumentationOnlyChange([])).toBe(false);
    });

    it("пропускает полный CI только для документационного pull request", () => {
        expect(shouldRunFullCI("pull_request", modify("docs/architecture.md"))).toBe(false);
        expect(shouldRunFullCI("pull_request", modify("src/app/page.tsx"))).toBe(true);
        expect(shouldRunFullCI("push", modify("docs/architecture.md"))).toBe(true);
    });
});

const source = "openspec/changes/favorites-product-list-page";
const archive = "openspec/changes/archive/2026-12-10-favorites-product-list-page";
const desktop = "screenshots/favorites-desktop.png";
const blob = "9ea5fa3bea853d4f37084dbf354ecbaecb120d22";
const other = "aea78a4a26b769694c435de0b45dac10587aace0";
const zero = "0".repeat(40);

function move(file: string, from = source, to = archive) {
    return `:100644 100644 ${blob} ${blob} R100\0${from}/${file}\0${to}/${file}\0`;
}

function modify(path: string) {
    return `:100644 100644 ${blob} ${other} M\0${path}\0`;
}

const marker = move(".openspec.yaml");
const image = move(desktop);
const docs = modify("openspec/specs/favorites/spec.md");

describe("архивирование скриншотов в Git diff --raw -z", () => {
    it("учитывает оба скриншота и перенос описания из PR #160 в любом порядке", () => {
        const images = image + move("screenshots/favorites-mobile.png");
        expect(shouldRunFullCI("pull_request", marker + images + docs)).toBe(false);
        expect(shouldRunFullCI("pull_request", images + docs + marker)).toBe(false);
        expect(shouldRunFullCI("push", marker + images + docs)).toBe(true);
    });

    it("сохраняет документационный режим для добавлений, удалений и переноса Markdown", () => {
        const added = `:000000 100644 ${zero} ${blob} A\0README.md\0`;
        const removed = `:100644 000000 ${blob} ${zero} D\0docs/old.md\0`;
        expect(shouldRunFullCI("pull_request", added + removed + move("tasks.md"))).toBe(false);
    });

    it.each([
        ["нет описания", image],
        ["изменение содержимого", marker + modify(`${archive}/${desktop}`)],
        ["новый PNG", marker + `:000000 100644 ${zero} ${blob} A\0${archive}/${desktop}\0`],
        ["удалённый PNG", marker + `:100644 000000 ${blob} ${zero} D\0${source}/${desktop}\0`],
        ["разные blob SHA", marker + image.replace(blob, other)],
        ["нулевой SHA", marker + image.replaceAll(blob, zero)],
        ["метаданные изменены", image + marker.replace(blob, other)],
        ["другое описание", image + marker.replaceAll("favorites-product-list-page", "another")],
        ["код как источник переноса", image.replace(source, "src") + marker],
        ["неполное совпадение", marker + image.replace("R100", "R099")],
        ["симлинк", marker + image.replaceAll("100644", "120000")],
        ["права изменились", marker + image.replace("100644", "100755")],
        ["другое имя", marker + image.replace("desktop.png", "new.png")],
        ["другой change", marker + move(desktop, "openspec/changes/other")],
        ["другая дата", marker + move(desktop, source, archive.replace("12-10", "12-11"))],
        ["несуществующая дата", (marker + image).replaceAll("12-10", "02-31")],
        ["обратный перенос", marker + move(desktop, archive, source)],
        ["не PNG", marker + move("screenshots/not.png.js")],
        ["вложенный путь", marker + move("screenshots/other/a.png")],
        ["код рядом", marker + image + modify("src/app/page.tsx")],
        ["код переименован в документацию", marker + image + move("a.md", "src", "docs")],
        ["неизвестный статус", marker + image + docs.replace(" M", " X")],
        ["нет второго пути", marker + image.split(archive)[0]],
        ["пустой путь", marker + modify("")],
        ["невозможный режим", image + marker.replace("100644", "000000")],
        ["одинаковые пути", image + marker.replace(archive, source)],
        ["нет завершающего NUL", (marker + image).slice(0, -1)],
        ["пустой diff", ""],
    ])("требует полный CI: %s", (_, diff) => {
        expect(shouldRunFullCI("pull_request", diff)).toBe(true);
    });
});
