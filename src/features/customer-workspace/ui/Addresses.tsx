"use client";
import { useActionState } from "react";
import { Button, TextField, Notice } from "@/shared/ui";
import { ConsentField, usePolicyVersion } from "@/shared/ui/consent/ConsentField";
import { updateAddresses } from "../api/actions";
import styles from "./Workspace.module.css";

const feedback = {
    idle: "",
    saved: "Адрес сохранён",
    deleted: "Адрес удалён из кабинета",
    invalid: "Укажите населённый пункт, улицу и дом (от 5 до 240 символов).",
    consent: "Проверьте согласие с актуальной политикой.",
    denied: "Сеанс или адрес изменился. Обновите страницу.",
    limit: "Можно сохранить до 10 адресов. Удалите один, чтобы добавить новый.",
    unavailable: "Не удалось изменить адреса. Повторите попытку позже.",
};
export function Addresses({
    addresses,
    tag,
}: {
    addresses: Array<{ id: string; address: string }>;
    tag: string;
}) {
    const [state, action, pending] = useActionState(updateAddresses, "idle");
    const version = usePolicyVersion();
    return (
        <section
            className={styles.workspace}
            aria-labelledby="account-addresses"
            aria-busy={pending}
        >
            <h2 id="account-addresses">Адреса доставки</h2>
            {!addresses.length && <p>Сохранённые адреса можно выбрать при оформлении заказа.</p>}
            {addresses.map(({ id, address }) => (
                <details key={id}>
                    <summary>{address}</summary>
                    <form action={action}>
                        <input type="hidden" name="op" value="delete" />
                        <input type="hidden" name="sessionTag" value={tag} />
                        <input type="hidden" name="addressId" value={id} />
                        <p>В уже оформленных заказах адрес не изменится.</p>
                        <Button type="submit" variant="tertiary" size="small" disabled={pending}>
                            Удалить адрес
                        </Button>
                    </form>
                </details>
            ))}
            <details>
                <summary>Добавить адрес</summary>
                <form action={action}>
                    <input type="hidden" name="op" value="save" />
                    <input type="hidden" name="sessionTag" value={tag} />
                    <TextField
                        name="address"
                        label="Адрес доставки"
                        autoComplete="street-address"
                        placeholder="Город, улица, дом, квартира"
                        required
                        minLength={5}
                        maxLength={240}
                    />
                    <ConsentField />
                    <Button disabled={pending || !version} type="submit" variant="secondary">
                        {pending ? "Сохраняем…" : "Сохранить адрес"}
                    </Button>
                </form>
            </details>
            <div aria-live="polite">
                {state !== "idle" && (
                    <Notice
                        variant={state === "saved" || state === "deleted" ? "success" : "error"}
                    >
                        {feedback[state]}
                    </Notice>
                )}
            </div>
        </section>
    );
}
