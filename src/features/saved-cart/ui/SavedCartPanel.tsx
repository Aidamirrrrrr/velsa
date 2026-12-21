"use client";
import NextLink from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useCartStore } from "@/entities/cart";
import { formatPrice } from "@/shared/lib/format";
import { Button, Icon, Modal } from "@/shared/ui";
import { changeSavedCart } from "../api/actions";
import type { CartCommand, CartHeader, CartPreview } from "../model/types";
import styles from "./SavedCartPanel.module.css";

type View = "save" | "delete" | CartPreview | null;

export function SavedCartPanel({ initial }: { initial: CartHeader | null }) {
    const items = useCartStore((s) => s.items);
    const [header, setHeader] = useState(initial);
    const [pending, start] = useTransition();
    const [view, setView] = useState<View>(null);
    const dialogTrigger = useRef<HTMLButtonElement | null>(null);
    const returnAfterPending = useRef(false);
    const [message, setMessage] = useState("");
    const [expired, setExpired] = useState(false);

    useEffect(() => {
        if (!returnAfterPending.current || pending || view !== null) return;
        returnAfterPending.current = false;
        const trigger = dialogTrigger.current;
        const active = document.activeElement;
        if (trigger?.isConnected && !trigger.disabled && (!active || active === document.body)) {
            trigger.focus({ preventScroll: true });
        }
    }, [pending, view]);

    function run(command: CartCommand) {
        if (!header || pending) return;
        returnAfterPending.current = view !== null;
        const before = useCartStore.getState().items;
        setMessage("");
        start(async () => {
            try {
                const result = await changeSavedCart(header, command);
                if (!("header" in result)) {
                    setView(null);
                    if (result.status === "denied" || result.status === "stale") {
                        setExpired(true);
                        setMessage("Сеанс или сохранённая корзина изменились. Обновите страницу.");
                    } else
                        setMessage(
                            result.status === "invalid"
                                ? "Проверьте наличие, количество и размеры. Можно сохранить до 50 позиций."
                                : "Не удалось выполнить действие. Повторите попытку.",
                        );
                    return;
                }
                setHeader(result.header);
                if (result.status === "preview") {
                    setView(result.preview);
                    if (command.op === "restore")
                        setMessage("Цена или наличие изменились. Проверьте обновлённый состав.");
                    return;
                }
                setView(null);
                if (result.status === "restored") {
                    if (before !== useCartStore.getState().items) {
                        setMessage("Текущая корзина изменилась. Проверьте её перед заменой.");
                        return;
                    }
                    useCartStore.setState({ items: result.preview.items });
                    setMessage("Корзина восстановлена по текущим ценам.");
                } else
                    setMessage(
                        result.status === "saved"
                            ? "Корзина сохранена в кабинете."
                            : "Сохранённая копия удалена. Текущая корзина не изменилась.",
                    );
            } catch {
                setView(null);
                setMessage("Нет связи с магазином. Повторите попытку.");
            }
        });
    }
    function save() {
        run({
            op: "save",
            lines: JSON.stringify(
                items.map(({ productId, size, quantity }) => ({ productId, size, quantity })),
            ),
        });
    }
    if (!header && !items.length) return null;
    const preview = typeof view === "object" ? view : null;
    return (
        <section className={styles.snapshot} aria-labelledby="saved-cart-title" aria-busy={pending}>
            <h2 id="saved-cart-title">
                {header?.revision ? "Сохранённая корзина" : "Сохраните корзину"}
            </h2>
            {!header ? (
                <>
                    <p>
                        Войдите по электронной почте, чтобы сохранить товары и открыть их на другом
                        устройстве.
                    </p>
                    <NextLink className={styles.snapshot__login} href="/login">
                        Войти в кабинет <Icon name="arrow-chevron-right-2" size={16} />
                    </NextLink>
                </>
            ) : (
                <>
                    <p>
                        {header.expiresAt
                            ? "Копия доступна до " +
                              new Date(header.expiresAt).toLocaleDateString("ru-RU") +
                              ". При восстановлении проверим цены и наличие."
                            : "Сохраним все товары на 30 дней. Их можно открыть на другом устройстве после входа."}
                    </p>
                    <div className={styles.snapshot__actions}>
                        {items.length > 0 && (
                            <Button
                                disabled={pending || expired}
                                onClick={(event) => {
                                    if (header.revision) {
                                        dialogTrigger.current = event.currentTarget;
                                        setView("save");
                                    } else {
                                        save();
                                    }
                                }}
                            >
                                {header.revision ? "Обновить копию" : "Сохранить корзину"}
                            </Button>
                        )}
                        {header.revision && (
                            <>
                                <Button
                                    variant="secondary"
                                    disabled={pending || expired}
                                    onClick={(event) => {
                                        dialogTrigger.current = event.currentTarget;
                                        run({ op: "preview" });
                                    }}
                                >
                                    Восстановить
                                </Button>
                                <Button
                                    variant="tertiary"
                                    disabled={pending || expired}
                                    onClick={(event) => {
                                        dialogTrigger.current = event.currentTarget;
                                        setView("delete");
                                    }}
                                >
                                    Удалить копию
                                </Button>
                            </>
                        )}
                    </div>
                    <span role="status">{pending ? "Проверяем…" : message}</span>
                    {expired && (
                        <Button variant="tertiary" onClick={() => window.location.reload()}>
                            Обновить корзину
                        </Button>
                    )}
                    <Modal
                        returnFocusRef={dialogTrigger}
                        open={view !== null}
                        title={
                            preview
                                ? "Проверьте состав корзины"
                                : view === "delete"
                                  ? "Удалить сохранённую копию?"
                                  : "Заменить сохранённую копию?"
                        }
                        onClose={() => {
                            if (!pending) setView(null);
                        }}
                    >
                        <div className={styles.snapshot__dialog}>
                            {preview ? (
                                <>
                                    <p>
                                        {preview.items.length
                                            ? "Цены и количество обновлены по каталогу. Текущая корзина будет заменена."
                                            : "Этих товаров больше нет в наличии. Текущая корзина не изменится."}
                                    </p>
                                    {message && <p role="status">{message}</p>}
                                    {!!preview.unavailable && (
                                        <p>Недоступных позиций: {preview.unavailable}</p>
                                    )}
                                    {!!preview.reduced && (
                                        <p>Количество уменьшено в позициях: {preview.reduced}</p>
                                    )}
                                    <ul>
                                        {preview.items.map((row) => (
                                            <li key={JSON.stringify([row.productId, row.size])}>
                                                {row.name} {row.size} × {row.quantity} ·{" "}
                                                {formatPrice(row.price * row.quantity)}
                                            </li>
                                        ))}
                                    </ul>
                                    {preview.items.length > 0 && (
                                        <Button
                                            disabled={pending}
                                            onClick={() =>
                                                run({
                                                    op: "restore",
                                                    fingerprint: preview.fingerprint,
                                                })
                                            }
                                        >
                                            Заменить текущую корзину
                                        </Button>
                                    )}
                                </>
                            ) : (
                                <>
                                    <p>
                                        {view === "delete"
                                            ? "Товары на этом устройстве останутся в корзине."
                                            : "Вместо прежней копии сохраним все товары из этой корзины."}
                                    </p>
                                    <Button
                                        disabled={pending}
                                        onClick={() =>
                                            view === "delete" ? run({ op: "delete" }) : save()
                                        }
                                    >
                                        {view === "delete"
                                            ? "Да, удалить копию"
                                            : "Да, заменить копию"}
                                    </Button>
                                </>
                            )}
                            <Button
                                variant="tertiary"
                                disabled={pending}
                                onClick={() => setView(null)}
                            >
                                Отмена
                            </Button>
                        </div>
                    </Modal>
                </>
            )}
        </section>
    );
}
