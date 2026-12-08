module.exports = {
    ci: {
        collect: {
            url: ["http://localhost:3000/"],
            numberOfRuns: 1,
            startServerCommand: "npm run start",
            startServerReadyPattern: "Ready in",
            startServerReadyTimeout: 60_000,
            settings: {
                preset: "desktop",
            },
        },
        assert: {
            assertions: {
                "categories:performance": ["error", { minScore: 0.95 }],
                "categories:accessibility": ["error", { minScore: 0.95 }],
                "categories:best-practices": ["error", { minScore: 0.95 }],
                "categories:seo": ["error", { minScore: 1 }],
            },
        },
        upload: {
            target: "filesystem",
            outputDir: ".lighthouseci",
        },
    },
};
