import { requireCheck } from "../release/checks.mjs";

// Нужны и положительные записи, и доказательство прохождения отказа через прокси.
export function checkLogs(output) {
    const lines = output.trim().split("\n");
    requireCheck(
        lines.every((line) => /^status=\d{3} duration=\d+\.\d{3}$/.test(line)),
        "недопустимые поля журнала Nginx",
    );
    const statuses = new Set(lines.map((line) => line.slice(7, 10)));
    requireCheck(
        ["200", "308", "421"].every((status) => statuses.has(status)) &&
            (statuses.has("502") || statuses.has("504")),
        "неполный журнал Nginx",
    );
}

export function checkContainer(state, expected) {
    requireCheck(
        state.image === expected && !state.published && !state.privileged,
        "образ или изоляция контейнера",
    );
}

export function exercise(driver) {
    driver.probe("ready");
    driver.stop();
    driver.probe("outage");
    driver.start();
    driver.probe("recovered");
    checkLogs(driver.logs());
}
