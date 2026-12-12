"use client";

import NextLink from "next/link";
import { createContext, useContext } from "react";
import { Checkbox } from "../controls";
import styles from "./ConsentField.module.css";

export const PolicyContext = createContext<string | null>(null);
export const usePolicyVersion = () => useContext(PolicyContext);

/** Редакцию политики передаёт сервер. Новую версию пользователь принимает заново. */
export function ConsentField({ checked, error }: { checked?: boolean; error?: string }) {
    const version = usePolicyVersion();
    return (
        <div className={styles.consent}>
            <input type="hidden" name="policyVersion" value={version ?? ""} />
            <Checkbox
                key={version}
                name="consent"
                label="Согласен на обработку персональных данных"
                defaultChecked={!!version && checked}
                disabled={!version}
                error={error}
            />
            <p className={styles.consent__text}>
                {!version && "Приём заявок временно недоступен. "}
                <NextLink href="/privacy" target="_blank" rel="noopener noreferrer">
                    Политика конфиденциальности и обработки персональных данных
                </NextLink>
            </p>
        </div>
    );
}
