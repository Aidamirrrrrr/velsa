"use client";
import { useHydrated } from "@/shared/lib/useHydrated";
import { useActionState, useState } from "react";
import { nextStatuses, statusText, type EntryKind } from "@/shared/lib/orderStatus";
import { Button, Modal } from "@/shared/ui";
import { changeStatus } from "../api/actions";
import styles from "./Staff.module.css";

const feedback = {
    idle: "",
    ok: "Статус изменён",
    denied: "Нет доступа. Обновите страницу.",
    stock: "Проверьте наличие товаров. Статус и остатки не изменены.",
    stale: "Другой сотрудник уже обработал запись. Проверьте текущий статус.",
    unavailable: "Не удалось сохранить статус. Повторите попытку.",
};
export function Transition({
    tag,
    entity,
    id,
    status,
}: {
    tag: string;
    entity: EntryKind;
    id: string;
    status: string;
}) {
    const ready = useHydrated();
    const options = nextStatuses(entity, status);
    const [next, setNext] = useState("");
    const [state, submit, pending] = useActionState(changeStatus, "idle");
    return (
        <div className={styles.staff__actions}>
            {options.map((value) => (
                <Button
                    key={value}
                    variant={value === "cancelled" ? "tertiary" : "secondary"}
                    size="small"
                    disabled={!ready || pending}
                    onClick={() => setNext(value)}
                >
                    {value === "processed"
                        ? "Отметить обработанной"
                        : value === "confirmed"
                          ? "Подтвердить заказ"
                          : value === "completed"
                            ? "Завершить заказ"
                            : "Отменить заказ"}
                </Button>
            ))}
            <span role={state === "idle" || state === "ok" ? "status" : "alert"}>
                {pending ? "Обновляем…" : feedback[state]}
            </span>
            <Modal title="Изменить статус?" open={!!next} onClose={() => setNext("")}>
                <form action={submit} onSubmit={() => setNext("")}>
                    <input type="hidden" name="sessionTag" value={tag} />
                    <input type="hidden" name="entity" value={entity} />
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="previous" value={status} />
                    <input type="hidden" name="next" value={next} />
                    <p>
                        № {id}: {statusText(entity, status)} → {statusText(entity, next)}
                    </p>
                    {next === "confirmed" && (
                        <p>
                            Доступные складские позиции будут списаны при подтверждении. Предзаказ
                            не меняет остатки.
                        </p>
                    )}
                    {next === "cancelled" && status === "confirmed" && (
                        <p>На склад вернутся только позиции, ранее списанные при подтверждении.</p>
                    )}
                    <div className={styles.staff__actions}>
                        <Button type="submit" disabled={!ready || pending}>
                            Сохранить статус
                        </Button>
                        <Button variant="tertiary" onClick={() => setNext("")}>
                            Вернуться
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
