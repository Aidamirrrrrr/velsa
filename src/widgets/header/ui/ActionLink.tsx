import NextLink from "next/link";

import { Icon, type IconName } from "@/shared/ui";

import styles from "./header.module.css";

/** Ссылка-действие шапки: иконка и подпись. */
export function ActionLink({
    href,
    label,
    icon,
    compact = false,
}: {
    href: string;
    label: string;
    icon: IconName;
    compact?: boolean;
}) {
    return (
        <NextLink
            href={href}
            className={[styles.header__action, compact && styles["header__action--compact"]]
                .filter(Boolean)
                .join(" ")}
            aria-label={label}
        >
            <span className={styles["header__action-icon"]}>
                <Icon name={icon} loading="eager" />
            </span>
            <span className={styles["header__action-label"]} aria-hidden="true">
                {label}
            </span>
        </NextLink>
    );
}
