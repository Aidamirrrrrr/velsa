import type { ReactNode } from "react";
import styles from "./Notice.module.css";
export function Notice({
    children,
    variant = "info",
}: {
    children: ReactNode;
    variant?: "info" | "success" | "error" | "loading";
}) {
    return (
        <p
            className={styles.notice}
            data-variant={variant}
            role={variant === "error" ? "alert" : "status"}
        >
            {children}
        </p>
    );
}
