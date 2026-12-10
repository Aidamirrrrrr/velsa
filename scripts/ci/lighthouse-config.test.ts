import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

type LighthouseConfig = {
    ci: {
        collect: { numberOfRuns: number };
        assert: {
            aggregationMethod?: string;
            assertions: Record<string, [string, { minScore?: number }]>;
        };
    };
};

const require = createRequire(import.meta.url);
const { ci } = require("../../lighthouserc.cjs") as LighthouseConfig;

describe("Lighthouse CI configuration", () => {
    it("uses three runs and median aggregation", () => {
        expect(ci.collect.numberOfRuns).toBe(3);
        expect(ci.assert.aggregationMethod).toBe("median-run");
    });

    it("keeps the minimum Performance score at 0.95", () => {
        expect(ci.assert.assertions["categories:performance"]).toEqual([
            "error",
            { minScore: 0.95 },
        ]);
    });
});
