import { randomUUID } from "node:crypto";
import { RecordEditor } from "./RecordEditor";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/shared/api/prisma";
import { sessionDigest } from "@/shared/api/customerSession";
import { formatPrice } from "@/shared/lib/format";
import { statusText, orderStatus, requestStatus } from "@/shared/lib/orderStatus";
import { Button, Breadcrumbs, Link, TextField, Select } from "@/shared/ui";
import {
    actions,
    activityEventsLink,
    eventRoles,
    staffLink,
    tabs,
    type Filters,
    type Search,
} from "../model/filters";
import { staffQueue } from "../api/repository";
import { Transition } from "./Transition";
import styles from "./Staff.module.css";

function asOptions(values: Record<string, string>) {
    return Object.entries(values).map(([value, label]) => ({ label, value }));
}
function roleLabel(role: string) {
    return Object.hasOwn(eventRoles, role)
        ? eventRoles[role as keyof typeof eventRoles]
        : "Роль не указана";
}
function timestamp(date: Date) {
    return (
        <time dateTime={date.toISOString()}>
            {date.toLocaleString("ru-RU", {
                timeZone: "UTC",
                dateStyle: "short",
                timeStyle: "short",
            })}{" "}
            UTC
        </time>
    );
}

function FilterForm({ f }: { f: Filters }) {
    return (
        <form className={styles.staff__filters} method="get" action="/staff" aria-label="Фильтры">
            <input type="hidden" name="tab" value={f.tab} />
            {f.personal ? (
                <>
                    <TextField
                        name="actor"
                        label="ID сотрудника"
                        defaultValue={f.actor}
                        maxLength={64}
                        autoComplete="off"
                    />
                    <Select
                        name="actorRole"
                        label="Роль на момент действия"
                        options={asOptions(eventRoles)}
                        placeholder="Все"
                        defaultValue={f.actorRole}
                    />
                    <Select
                        name="entity"
                        label="Объект"
                        options={asOptions({ order: "Заказ", request: "Заявка", product: "Товар" })}
                        placeholder="Все"
                        defaultValue={f.entity}
                    />
                    <Select
                        name="action"
                        label="Действие"
                        options={asOptions(actions)}
                        placeholder="Все"
                        defaultValue={f.action}
                    />
                </>
            ) : (
                <>
                    <TextField
                        label={
                            f.tab === "orders"
                                ? "Номер заказа"
                                : f.tab === "products"
                                  ? "Адрес или ID товара"
                                  : "ID заявки"
                        }
                        autoComplete="off"
                        name="id"
                        maxLength={64}
                        defaultValue={f.id}
                    />
                    {f.tab !== "products" && (
                        <Select
                            label="Статус"
                            name="status"
                            options={asOptions(f.tab === "orders" ? orderStatus : requestStatus)}
                            placeholder="Все"
                            defaultValue={f.status}
                        />
                    )}
                </>
            )}
            <TextField label="С даты, UTC" name="from" type="date" defaultValue={f.start} />
            <TextField label="По дату, UTC" name="to" type="date" defaultValue={f.end} />
            <div className={styles.staff__actions}>
                <Button type="submit">Применить</Button>
                <NextLink href={"/staff?tab=" + f.tab}>Сбросить</NextLink>
            </div>
        </form>
    );
}

export async function Staff({ query }: { query: Search }) {
    const result = await staffQueue(prisma, await sessionDigest(), query);
    if (!result) notFound();
    if (result.tab === "invalid")
        return (
            <div className={styles.staff}>
                <h1>Проверьте фильтры</h1>
                <p>Укажите корректные значения и период не дольше 366 дней.</p>
                <Link href="/staff">Очистить фильтры</Link>
            </div>
        );
    const f = result.filters;
    return (
        <div className={styles.staff}>
            <Breadcrumbs
                items={[
                    { href: "/account", label: "Личный кабинет" },
                    { href: "/staff", label: "Рабочий кабинет" },
                ]}
            />
            <h1>Рабочий кабинет</h1>
            <nav className={styles.staff__tabs} aria-label="Рабочие разделы">
                {Object.entries(tabs)
                    .filter(
                        ([id]) =>
                            result.role === "owner" ||
                            id === "orders" ||
                            id === "requests" ||
                            id === "products",
                    )
                    .map(([id, title]) => (
                        <NextLink
                            key={id}
                            href={"/staff?tab=" + id}
                            prefetch={false}
                            aria-current={id === result.tab ? "page" : undefined}
                        >
                            {title}
                        </NextLink>
                    ))}
            </nav>
            <h2>{tabs[result.tab]}</h2>
            <FilterForm key={f.personal ? staffLink(f, {}) : undefined} f={f} />
            {f.personal && (
                <p>
                    События за выбранные даты включительно. Учитываются только успешно сохранённые
                    действия.
                </p>
            )}
            {!result.rows.length && <p role="status">По выбранным условиям записей нет.</p>}
            <div className={styles.staff__grid}>
                {result.tab === "products" && (
                    <>
                        <article>
                            <h3>Новая карточка</h3>
                            {result.categories.length ? (
                                <details>
                                    <summary>Создать товар</summary>
                                    <RecordEditor
                                        kind="product"
                                        categories={result.categories}
                                        requestId={randomUUID()}
                                        tag={result.tag}
                                    />
                                </details>
                            ) : (
                                <p>Для добавления товара нужна категория каталога.</p>
                            )}
                        </article>
                        {result.rows.map((row) => (
                            <article key={row.id}>
                                <div className={styles.staff__heading}>
                                    <h3>{row.name}</h3>
                                    <span>{row.stock} шт.</span>
                                </div>
                                <p>
                                    от {formatPrice(row.price)} · Вариантов: {row.variants.length}
                                </p>
                                <NextLink href={"/product/" + row.slug} prefetch={false}>
                                    Открыть на витрине
                                </NextLink>
                                <details>
                                    <summary>Изменить товар</summary>
                                    <RecordEditor
                                        kind="product"
                                        product={row}
                                        categories={result.categories}
                                        requestId={randomUUID()}
                                        tag={result.tag}
                                    />
                                </details>
                            </article>
                        ))}
                    </>
                )}
                {result.tab === "orders" &&
                    result.rows.map((order) => (
                        <article key={order.id}>
                            <div className={styles.staff__heading}>
                                <h3>Заказ № {order.id}</h3>
                                <span>{statusText("order", order.status)}</span>
                            </div>
                            {timestamp(order.createdAt)}
                            <p>
                                {order.name} · <a href={"tel:+" + order.phone}>{order.phone}</a>
                            </p>
                            <details>
                                <summary>Состав на {formatPrice(order.total)}</summary>
                                <ul>
                                    {order.items.map((item) => (
                                        <li key={item.id}>
                                            {item.name}
                                            {item.size ? ", " + item.size : ""} · {item.quantity} ×{" "}
                                            {formatPrice(item.price)}
                                            {item.preorder ? " · Предзаказ" : ""}
                                        </li>
                                    ))}
                                </ul>
                                <p>Доставка: {order.delivery || "Уточнить"}</p>
                                <p>Оплата: {order.payment || "Уточнить"}</p>
                                {order.address && <p>Адрес: {order.address}</p>}
                                {order.comment && <p>Комментарий: {order.comment}</p>}
                            </details>
                            <details>
                                <summary>Заметки сотрудников</summary>
                                {order.notes.length > 0 && (
                                    <>
                                        <p>Последние заметки (до 10)</p>
                                        <ul>
                                            {order.notes.map((note) => (
                                                <li key={note.id}>
                                                    {timestamp(note.createdAt)}
                                                    <p>{note.content}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                                <RecordEditor
                                    kind="note"
                                    id={order.id}
                                    tag={result.tag}
                                    requestId={randomUUID()}
                                />
                            </details>
                            <Transition
                                entity="order"
                                tag={result.tag}
                                id={String(order.id)}
                                status={order.status}
                            />
                        </article>
                    ))}
                {result.tab === "requests" &&
                    result.rows.map((row) => (
                        <article key={row.id}>
                            <div className={styles.staff__heading}>
                                <h3>{row.company || row.name}</h3>
                                <span>{statusText("request", row.status)}</span>
                            </div>
                            {timestamp(row.createdAt)}
                            <p>
                                {row.name} · <a href={"tel:+" + row.phone}>{row.phone}</a>
                            </p>
                            {row.email && <a href={"mailto:" + row.email}>{row.email}</a>}
                            {row.city && <p>{row.city}</p>}
                            {row.message && <p>{row.message}</p>}
                            <small>
                                Заявка {row.id} · Источник: {row.source}
                            </small>
                            <Transition
                                entity="request"
                                tag={result.tag}
                                id={row.id}
                                status={row.status}
                            />
                        </article>
                    ))}
                {result.tab === "events" &&
                    result.rows.map((row) => {
                        const section =
                            row.entity === "order"
                                ? "orders"
                                : row.entity === "product"
                                  ? "products"
                                  : "requests";
                        return (
                            <article key={row.id}>
                                <h3>{actions[row.action as keyof typeof actions] ?? row.action}</h3>
                                {timestamp(row.createdAt)}
                                <p>
                                    {roleLabel(row.role)} · {row.actorId}
                                </p>
                                {(row.entity === "order" || row.entity === "request") &&
                                    row.action.endsWith(".status") && (
                                        <p>
                                            {statusText(row.entity, row.previous)} →{" "}
                                            {statusText(row.entity, row.next)}
                                        </p>
                                    )}
                                <NextLink
                                    prefetch={false}
                                    href={
                                        "/staff?tab=" +
                                        section +
                                        "&id=" +
                                        encodeURIComponent(row.entityId)
                                    }
                                >
                                    К записи № {row.entityId}
                                </NextLink>
                                <small>Операция: {row.requestId}</small>
                            </article>
                        );
                    })}
                {result.tab === "activity" &&
                    result.rows.map((row) => (
                        <article key={row.actorId + "-" + row.role + "-" + row.action}>
                            <h3>
                                {actions[row.action as keyof typeof actions] ?? row.action} ·{" "}
                                {row._count._all}
                            </h3>
                            <p>
                                {roleLabel(row.role)} · ID сотрудника: {row.actorId}
                            </p>
                            <NextLink prefetch={false} href={activityEventsLink(f, row)}>
                                Показать события
                            </NextLink>
                        </article>
                    ))}
            </div>
            {(f.page > 1 || result.more) && (
                <nav className={styles.staff__actions} aria-label="Страницы записей">
                    {f.page > 1 && (
                        <NextLink href={staffLink(f, { page: f.page - 1 })}>Назад</NextLink>
                    )}
                    <span>Страница {f.page}</span>
                    {result.more && f.page < 10000 && (
                        <NextLink href={staffLink(f, { page: f.page + 1 })}>Далее</NextLink>
                    )}
                </nav>
            )}
        </div>
    );
}
