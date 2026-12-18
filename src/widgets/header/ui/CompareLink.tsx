"use client";
import NextLink from "next/link";
import { useComparison } from "@/features/compare";
import { Icon } from "@/shared/ui";
import styles from "./header.module.css";

export function CompareLink({ compact = false }: { compact?: boolean }) {
    const { ids } = useComparison();
    if (!ids.length) return null;
    return (
        <NextLink
            href="/compare"
            aria-label={"Сравнение, товаров: " + ids.length}
            className={[styles.header__action, compact && styles["header__action--compact"]]
                .filter(Boolean)
                .join(" ")}
        >
            <span className={styles["header__action-icon"]}>
                <Icon name="action-compare" />
                <span className={styles["header__action-badge"]} aria-hidden="true">
                    {ids.length}
                </span>
            </span>
            <span className={styles["header__action-label"]} aria-hidden="true">
                Сравнение
            </span>
        </NextLink>
    );
}
