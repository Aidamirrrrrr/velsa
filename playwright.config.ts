import { randomUUID } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Случайные локальные адреса .test действуют только на время одного запуска.
const seed = (process.env.PW_VELSA_RUN ??= randomUUID());
export const testEnvironment = {
    VELSA_TEST_FORMS: "isolated",
    VELSA_STAFF_DIRECTORY: JSON.stringify(
        ["manager", "owner"].map((role) => ({ role, email: role + "-" + seed + "@example.test" })),
    ),
    VELSA_CHECKOUT_OPTIONS: "",
};

export default defineConfig({
    testDir: "./tests/e2e",
    globalSetup: "./tests/e2e/global-setup.ts",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI ? "github" : "list",
    use: {
        baseURL: "http://localhost:3000",
        trace: "on-first-retry",
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },
    ],
    webServer: {
        env: testEnvironment,
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
