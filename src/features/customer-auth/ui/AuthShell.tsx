import type { ReactNode } from "react";
import { Breadcrumbs } from "@/shared/ui";
import styles from "./Auth.module.css";

type Props = { label: string; href: string; children: ReactNode };

export function AuthShell({ label, href, children }: Props) {
    return (
        <section className={styles.auth} aria-label={label}>
            <div className={styles.auth__container}>
                <Breadcrumbs
                    className={styles.auth__breadcrumbs}
                    items={[
                        { label: "Главная", href: "/" },
                        { label, href },
                    ]}
                />
                <div className={styles.auth__panel}>{children}</div>
            </div>
        </section>
    );
}
