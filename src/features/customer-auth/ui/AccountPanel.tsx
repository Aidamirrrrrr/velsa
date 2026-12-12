"use client";

import NextLink from "next/link";
import { useActionState, useState } from "react";
import { Button, Icon, TextField } from "@/shared/ui";
import { logout, updateName } from "../api/actions";
import styles from "./Auth.module.css";

type Profile = { email: string; name: string | null };

export function AccountPanel({ profile }: { profile: Profile }) {
    const [value, setValue] = useState(profile.name ?? "");
    const [dirty, setDirty] = useState(false);
    const [state, save, saving] = useActionState(updateName, "idle");
    const [exitState, exit, leaving] = useActionState(logout, "idle");
    const busy = saving || leaving;
    return (
        <>
            <Icon name="action-user-check" size={32} className={styles.auth__icon} />
            <div className={styles.auth__heading}>
                <h1 className={styles.auth__title}>Личный кабинет</h1>
                <p className={styles.auth__description}>{profile.email}</p>
            </div>
            {busy && (
                <span role="status" className="u-visually-hidden">
                    {saving ? "Сохраняем изменения" : "Завершаем сеанс"}
                </span>
            )}
            <form
                className={styles.auth__form}
                action={save}
                aria-busy={saving}
                onSubmit={() => setDirty(false)}
            >
                <div aria-live="polite">
                    <TextField
                        label="Имя"
                        name="name"
                        autoComplete="given-name"
                        maxLength={80}
                        value={value}
                        onChange={(event) => {
                            setDirty(true);
                            setValue(event.target.value);
                        }}
                        readOnly={busy}
                        placeholder="Как к вам обращаться?"
                        error={
                            !dirty && state === "invalid"
                                ? "Проверьте имя и уберите лишние символы"
                                : undefined
                        }
                        success={
                            !dirty && !saving && state === "saved"
                                ? "Изменения сохранены"
                                : undefined
                        }
                    />
                </div>
                {state === "unavailable" && (
                    <p role="alert" className={styles.auth__error}>
                        Не удалось сохранить имя. Попробуйте позже.
                    </p>
                )}
                <Button type="submit" size="large" disabled={busy}>
                    {saving ? "Сохраняем…" : "Сохранить изменения"}
                </Button>
            </form>
            <NextLink className="ui-link" href="/cart">
                Моя корзина и сохранённая копия
            </NextLink>
            <form className={styles.auth__form} action={exit} aria-busy={leaving}>
                {exitState === "unavailable" && (
                    <p role="alert" className={styles.auth__error}>
                        Не удалось выйти. Попробуйте ещё раз.
                    </p>
                )}
                <Button variant="secondary" type="submit" size="large" disabled={busy}>
                    {leaving ? "Выходим…" : "Выйти"}
                </Button>
            </form>
        </>
    );
}
