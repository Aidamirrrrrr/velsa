import { orderStatus, requestStatus } from "@/shared/lib/orderStatus";

export const tabs = {
    orders: "Заказы",
    requests: "Заявки",
    products: "Товары",
    events: "Журнал",
    activity: "Активность",
};
export const eventRoles = { manager: "Менеджер", owner: "Владелец" };
export const actions = {
    "order.status": "Смена статуса заказа",
    "request.status": "Обработка заявки",
    "order.note": "Заметка о заказе",
    "product.create": "Создание товара",
    "product.edit": "Изменение товара",
};
export type Tab = keyof typeof tabs;
export type Search = Record<string, string | string[] | undefined>;
export const pageSize = 20;

function day(raw: string) {
    if (!/^20\d\d-[01]\d-[0-3]\d$/.test(raw)) return null;
    const date = new Date(raw + "T00:00:00.000Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === raw ? date : null;
}

/** Параметры содержат только ID и перечисления, не имена и телефоны. */
export function filters(search: Search, now = new Date()) {
    const fields = [
        "tab",
        "page",
        "from",
        "to",
        "status",
        "actor",
        "actorRole",
        "action",
        "entity",
        "id",
    ];
    if (
        Object.entries(search).some(
            ([k, v]) => !fields.includes(k) || typeof v !== "string" || v.length > 80,
        )
    )
        return null;
    const params = Object.fromEntries(Object.entries(search).filter(([, v]) => !!v)) as Record<
        string,
        string
    >;
    const tab = (params.tab || "orders") as Tab;
    if (!Object.hasOwn(tabs, tab) || !/^([1-9]\d{0,3}|10000)$/.test(params.page || "1"))
        return null;
    const personal = tab === "events" || tab === "activity";
    const start =
        params.from ||
        (personal ? new Date(now.getTime() - 29 * 86400000).toISOString().slice(0, 10) : "");
    const end = params.to || (personal ? now.toISOString().slice(0, 10) : "");
    const from = start ? day(start) : null;
    const to = end ? day(end) : null;
    if (
        (start && !from) ||
        (end && !to) ||
        (from && to && (from > to || to.getTime() - from.getTime() >= 366 * 86400000))
    )
        return null;
    const { actor = "", actorRole = "", entity = "", action = "", status = "", id = "" } = params;
    if (
        (actor && !/^[a-zA-Z0-9_-]{1,64}$/.test(actor)) ||
        (actorRole && !Object.hasOwn(eventRoles, actorRole)) ||
        (entity && entity !== "order" && entity !== "request" && entity !== "product") ||
        (action && !Object.hasOwn(actions, action)) ||
        (status && !Object.hasOwn(tab === "orders" ? orderStatus : requestStatus, status)) ||
        (tab === "products" && status) ||
        (personal && (status || id)) ||
        (!personal && (actor || actorRole || action || entity)) ||
        (id &&
            (tab === "orders"
                ? !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647
                : !/^[a-z0-9_-]{1,64}$/i.test(id)))
    )
        return null;
    const page = Number(params.page || 1);
    return {
        tab,
        actor,
        actorRole,
        entity,
        action,
        status,
        id,
        start,
        end,
        page,
        createdAt: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lt: new Date(to.getTime() + 86400000) } : {}),
        },
        skip: (page - 1) * pageSize,
        personal,
    };
}

export type Filters = NonNullable<ReturnType<typeof filters>>;
export function staffLink(f: Filters, patch: Record<string, string | number>) {
    const values = {
        tab: f.tab,
        actor: f.actor,
        actorRole: f.actorRole,
        entity: f.entity,
        action: f.action,
        status: f.status,
        id: f.id,
        from: f.start,
        to: f.end,
        page: f.page,
        ...patch,
    };
    const params = new URLSearchParams();
    Object.entries(values).forEach(([name, value]) => {
        if (value) params.set(name, String(value));
    });
    return "/staff?" + params.toString();
}

export function activityEventsLink(
    f: Filters,
    row: { actorId: string; role: string; action: string },
) {
    return staffLink(f, {
        tab: "events",
        actor: row.actorId,
        actorRole: row.role,
        action: row.action,
        page: 1,
    });
}
