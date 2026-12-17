import type { ReactNode } from "react";

import { Link } from "../link";

import styles from "./tag.module.css";

type TagBaseProps = {
    children: ReactNode;
    /** Тег-ссылка. Имеет приоритет над `pressed` и `onPress`. */
    href?: string;
    /** Переключаемый тег: состояние задаёт родитель. */
    pressed?: boolean;
    onPress?: () => void;
    /** Удаляемый тег: добавляет отдельную кнопку удаления. */
    /** Текст метки для имени кнопки удаления; обязателен для удаляемого тега, если children не строка. */
    label?: string;
    disabled?: boolean;
    /** Размер из кита: normal (36 px) или small (28 px). */
    size?: "normal" | "small";
    className?: string;
};

export type TagProps = TagBaseProps &
    (
        | { onRemove?: undefined; label?: string }
        | { onRemove: () => void; children: string; label?: string }
        | { onRemove: () => void; label: string }
    );

/** Метка, ссылка, переключаемый или удаляемый тег. */
export function Tag({
    children,
    href,
    pressed,
    onPress,
    onRemove,
    label,
    disabled,
    size = "normal",
    className,
}: TagProps) {
    const classes = [styles.tag, className].filter(Boolean).join(" ");
    const name = label ?? (typeof children === "string" ? children : "");
    const toggleable = pressed !== undefined || onPress !== undefined;

    let body: ReactNode = children;
    if (href && !disabled) {
        body = (
            <Link href={href} className={styles.tag__action}>
                {children}
            </Link>
        );
    } else if (href && disabled) {
        body = (
            <span role="link" aria-disabled="true">
                {children}
            </span>
        );
    } else if (toggleable) {
        body = (
            <button
                type="button"
                className={styles.tag__action}
                aria-pressed={pressed ?? false}
                disabled={disabled}
                onClick={onPress}
            >
                {children}
            </button>
        );
    }

    return (
        <span
            className={classes}
            data-size={size}
            data-disabled={disabled || undefined}
            aria-disabled={disabled || undefined}
        >
            {body}
            {onRemove && (
                <button
                    type="button"
                    className={styles.tag__remove}
                    aria-label={`Удалить: ${name}`}
                    disabled={disabled}
                    onClick={onRemove}
                >
                    <span aria-hidden="true">×</span>
                </button>
            )}
        </span>
    );
}
