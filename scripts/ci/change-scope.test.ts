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
        expect(shouldRunFullCI("pull_request", ["docs/architecture.md"])).toBe(false);
        expect(shouldRunFullCI("pull_request", ["src/app/page.tsx"])).toBe(true);
        expect(shouldRunFullCI("push", ["docs/architecture.md"])).toBe(true);
    });
});
