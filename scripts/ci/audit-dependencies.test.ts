import { describe, expect, it } from "vitest";

import {
    assertExactVersions,
    assertSafeAdvisories,
    checkNpmReport,
    workflowActions,
} from "./audit-dependencies.mjs";

describe("версии зависимостей", () => {
    it("принимает точные версии с адресным override", () => {
        expect(() =>
            assertExactVersions({
                dependencies: { next: "16.5.1" },
                devDependencies: { prisma: "7.10.1" },
                overrides: { "@prisma/config": { effect: "3.22.6" } },
            }),
        ).not.toThrow();
    });

    it.each(["^1.0.0", "~1.0.0", "latest", "*", "2", "1.2.3-beta.1", "01.2.3"])(
        "отклоняет %s в прямых зависимостях и overrides",
        (version) => {
            for (const section of ["dependencies", "devDependencies", "overrides"]) {
                expect(() => assertExactVersions({ [section]: { pkg: version } })).toThrow("pkg");
            }
            expect(() => assertExactVersions({ overrides: { parent: { pkg: version } } })).toThrow(
                "parent.pkg",
            );
        },
    );

    it("получает пакет и точную версию действия из YAML, а не из комментариев", () => {
        expect(
            workflowActions(`
jobs:
  test:
    steps:
      # uses: old/action@v1
      - uses: "actions/checkout@v7.0.1"
      - uses: org/repo/subdir@v2.3.4
      - run: echo ok
`),
        ).toEqual(["actions/checkout@7.0.1", "org/repo@2.3.4"]);
    });

    it("не пропускает внешнее действие с плавающей версией", () => {
        expect(() =>
            workflowActions("jobs: { build: { steps: [ { uses: actions/cache@v6 } ] } }"),
        ).toThrow("actions/cache");
    });
});

describe("блокирующие бюллетени", () => {
    it.each([
        { severity: "high", cvss: { score: 0 } },
        { severity: "critical" },
        { severity: "moderate", cvss: { score: 7 } },
        { severity: "medium", cvss_severities: { cvss_v4: { score: 8.2 } } },
    ])("учитывает уровень и оценку CVSS: %j", (advisory) => {
        expect(() => assertSafeAdvisories([{ ...advisory, ghsa_id: "GHSA-test" }])).toThrow(
            "GHSA-test",
        );
    });

    it("не блокирует низкий риск", () => {
        expect(() =>
            assertSafeAdvisories([{ ghsa_id: "GHSA-low", severity: "low", cvss: { score: 3 } }]),
        ).not.toThrow();
        expect(() => checkNpmReport({ auditReportVersion: 2, vulnerabilities: {} })).not.toThrow();
    });

    it("проверяет оценку во вложенном бюллетене npm, а не только общий уровень", () => {
        expect(() =>
            checkNpmReport({
                auditReportVersion: 2,
                vulnerabilities: {
                    example: {
                        severity: "moderate",
                        via: [
                            "another",
                            { url: "GHSA-npm", severity: "moderate", cvss: { score: 7.1 } },
                        ],
                    },
                },
            }),
        ).toThrow("GHSA-npm");
    });

    it("не принимает сбой источника вместо пустого результата аудита", () => {
        expect(() => checkNpmReport({ error: "registry unavailable" })).toThrow();
        expect(() => checkNpmReport({ auditReportVersion: 2, vulnerabilities: [] })).toThrow();
        expect(() => assertSafeAdvisories({ message: "rate limited" })).toThrow();
        expect(() => assertSafeAdvisories([{}])).toThrow();
    });
});
