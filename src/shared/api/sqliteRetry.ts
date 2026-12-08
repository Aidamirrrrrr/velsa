/** Код Prisma, в который адаптер SQLite превращает `SQLITE_BUSY`. */
const PRISMA_BUSY_CODE = "P1008";

/** Префикс кодов занятости в ошибках драйвера SQLite. */
const SQLITE_BUSY_PREFIX = "SQLITE_BUSY";

/** Сколько уровней `cause` просматривать в поисках кода занятости. */
const MAX_CAUSE_DEPTH = 5;

export type SqliteBusyRetryOptions = {
    /** Максимальное число запусков операции, включая первый. */
    maxAttempts?: number;
    /** Верхняя граница задержки перед вторым запуском, мс; дальше удваивается. */
    baseDelayMs?: number;
    /** Верхняя граница задержки между запусками, мс. */
    maxDelayMs?: number;
    /** Источник случайности в диапазоне [0, 1) для разброса задержки. */
    random?: () => number;
    /** Ожидание между запусками. */
    sleep?: (ms: number) => Promise<void>;
};

export const DEFAULT_SQLITE_BUSY_RETRY = {
    maxAttempts: 3,
    baseDelayMs: 50,
    maxDelayMs: 1000,
} as const;

function defaultSleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Проверяет, что ошибка означает занятость базы SQLite:
 * код Prisma `P1008` или код драйвера `SQLITE_BUSY*`, в том числе в цепочке `cause`.
 */
export function isSqliteBusyError(error: unknown): boolean {
    let current: unknown = error;

    for (let depth = 0; depth <= MAX_CAUSE_DEPTH; depth += 1) {
        if (typeof current !== "object" || current === null) {
            return false;
        }

        const { code } = current as { code?: unknown };
        if (
            code === PRISMA_BUSY_CODE ||
            (typeof code === "string" && code.startsWith(SQLITE_BUSY_PREFIX))
        ) {
            return true;
        }

        current = (current as { cause?: unknown }).cause;
    }

    return false;
}

function assertNonNegative(name: string, value: number): void {
    if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(`${name} должен быть неотрицательным числом`);
    }
}

/**
 * Задержка перед следующим запуском: случайное значение от нуля
 * до экспоненциально растущей границы (full jitter).
 */
function backoffDelay(
    attempt: number,
    baseDelayMs: number,
    maxDelayMs: number,
    random: () => number,
): number {
    const ceiling = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
    return Math.floor(random() * ceiling);
}

/**
 * Выполняет операцию с базой и повторяет её, пока SQLite занята.
 *
 * Повтор безопасен только для операций без внешних побочных эффектов:
 * при `SQLITE_BUSY` запрос не выполнен, а транзакция откатывается целиком.
 * HTTP-вызовы и отправку писем внутрь операции не помещать.
 *
 * @throws последнюю ошибку, если попытки исчерпаны, или сразу, если ошибка не связана с занятостью базы.
 * @throws {RangeError} если параметры повтора некорректны.
 */
export async function withSqliteBusyRetry<T>(
    operation: () => Promise<T>,
    options: SqliteBusyRetryOptions = {},
): Promise<T> {
    const {
        maxAttempts = DEFAULT_SQLITE_BUSY_RETRY.maxAttempts,
        baseDelayMs = DEFAULT_SQLITE_BUSY_RETRY.baseDelayMs,
        maxDelayMs = DEFAULT_SQLITE_BUSY_RETRY.maxDelayMs,
        random = Math.random,
        sleep = defaultSleep,
    } = options;

    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
        throw new RangeError("maxAttempts должен быть целым числом не меньше 1");
    }
    assertNonNegative("baseDelayMs", baseDelayMs);
    assertNonNegative("maxDelayMs", maxDelayMs);

    for (let attempt = 1; ; attempt += 1) {
        try {
            return await operation();
        } catch (error) {
            if (attempt >= maxAttempts || !isSqliteBusyError(error)) {
                throw error;
            }

            await sleep(backoffDelay(attempt, baseDelayMs, maxDelayMs, random));
        }
    }
}
