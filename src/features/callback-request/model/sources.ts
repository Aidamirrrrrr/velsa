/** Источники заявок, которые принимает сервер. */
export const CALLBACK_SOURCES = [
    "catalog-category",
    "home",
    "product",
    "partners",
    "designers",
] as const;

export type CallbackSource = (typeof CALLBACK_SOURCES)[number];

/** Источник по умолчанию: форма страницы категории. */
export const DEFAULT_CALLBACK_SOURCE: CallbackSource = "catalog-category";

function isCallbackSource(value: unknown): value is CallbackSource {
    return typeof value === "string" && CALLBACK_SOURCES.some((source) => source === value);
}

/**
 * Возвращает безопасный источник заявки.
 * Неизвестное или отсутствующее значение заменяется на источник каталога.
 */
export function resolveCallbackSource(value: FormDataEntryValue | null): CallbackSource {
    return isCallbackSource(value) ? value : DEFAULT_CALLBACK_SOURCE;
}
