import { describe, expect, it, vi, afterEach } from "vitest";
import { acceptedVersion, parseDocument, legalDocument } from "./legal";
import { trustedClientAddress } from "./clientAddress";

const fixture = {
    approved: true,
    sections: [{ title: "Пример", paragraphs: ["Тестовый абзац."] }],
};
afterEach(() => vi.unstubAllEnvs());

describe("Проверка условий формы", () => {
    it("не принимает отсутствующие, пустые, неутверждённые или небезопасные документы", () => {
        for (const raw of [
            undefined,
            "{",
            "null",
            JSON.stringify({ ...fixture, approved: false }),
            JSON.stringify({ ...fixture, sections: [] }),
            JSON.stringify({
                ...fixture,
                sections: [{ title: "Пример", paragraphs: ["<script>"] }],
            }),
        ])
            expect(parseDocument(raw)).toBeNull();
    });
    it("проверяет текущую редакцию и не принимает фикстуру в production", () => {
        vi.stubEnv("NODE_ENV", "production");
        vi.stubEnv("VELSA_TEST_FORMS", "isolated");
        vi.stubEnv("VELSA_PRIVACY_JSON", "");
        expect(legalDocument("privacy")).toBeNull();
        vi.stubEnv("VELSA_PRIVACY_JSON", JSON.stringify(fixture));
        const version = legalDocument("privacy")!.version;
        const form = new FormData();
        form.set("policyVersion", version);
        expect(acceptedVersion(form)).toBeNull();
        form.set("consent", "on");
        expect(acceptedVersion(form)).toBe(version);
        vi.stubEnv("VELSA_PRIVACY_JSON", JSON.stringify(fixture).replace("абзац", "текст"));
        expect(acceptedVersion(form)).toBeNull();
    });
    it("принимает только два одинаковых одиночных адреса за явно доверенной границей", () => {
        const h = new Headers({ "x-real-ip": "192.0.2.1", "x-forwarded-for": "192.0.2.1" });
        expect(trustedClientAddress(h, false)).toBe("shared");
        expect(trustedClientAddress(h, true)).toBe("192.0.2.1");
        for (const raw of ["192.0.2.2, 192.0.2.1", "192.0.2.2", "unknown"]) {
            h.set("x-forwarded-for", raw);
            expect(trustedClientAddress(h, true)).toBe("shared");
        }
    });
});
