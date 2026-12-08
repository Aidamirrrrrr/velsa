import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
            // Next подменяет `server-only` при сборке; в тестах серверных модулей
            // используем ту же пустую реализацию, что и для серверного окружения.
            "server-only": fileURLToPath(
                new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url),
            ),
        },
    },
    test: {
        environment: "jsdom",
        setupFiles: ["./vitest.setup.ts"],
        include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
        css: false,
    },
});
