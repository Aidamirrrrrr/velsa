export const orderStatus = {
    new: "Новый",
    confirmed: "Подтверждён",
    completed: "Завершён",
    cancelled: "Отменён",
} as const;

export const requestStatus = { new: "Новая", processed: "Обработана" } as const;
export type EntryKind = "order" | "request";

export function statusText(entity: EntryKind, value: string) {
    const labels: Record<string, string> = entity === "order" ? orderStatus : requestStatus;
    return Object.hasOwn(labels, value) ? labels[value] : "Статус уточняется";
}

export function nextStatuses(entity: EntryKind, status: string): string[] {
    if (entity === "request") return status === "new" ? ["processed"] : [];
    if (status === "new") return ["confirmed", "cancelled"];
    if (status === "confirmed") return ["completed", "cancelled"];
    return [];
}
