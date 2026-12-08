import { execSync } from "node:child_process";

const DATABASE_URL = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

function isLocked(error: unknown): boolean {
    if (!(error instanceof Error)) {
        return false;
    }
    const output = `${"stdout" in error ? String(error.stdout) : ""}${
        "stderr" in error ? String(error.stderr) : ""
    }${error.message}`;
    return output.includes("database is locked");
}

/**
 * Готовит базу перед e2e-тестами: применяет миграции и заполняет каталог.
 * CI не хранит `dev.db`, поэтому без этого шага страницы категорий отвечали бы 404.
 * Если локально уже запущен `next dev` и держит файл базы, подготовка пропускается:
 * сервер работает с той же базой, которая была заполнена раньше.
 */
export default function globalSetup(): void {
    try {
        execSync("npx prisma migrate deploy && npx prisma db seed", {
            stdio: "pipe",
            env: { ...process.env, DATABASE_URL },
        });
    } catch (error) {
        if (isLocked(error)) {
            console.warn(
                "База занята запущенным dev-сервером: e2e-тесты используют текущие данные.",
            );
            return;
        }
        if (error instanceof Error) {
            const stdout = "stdout" in error ? String(error.stdout) : "";
            const stderr = "stderr" in error ? String(error.stderr) : "";
            if (stdout) {
                console.error(stdout);
            }
            if (stderr) {
                console.error(stderr);
            }
        }
        throw error;
    }
}
