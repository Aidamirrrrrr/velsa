import type { ReactNode } from "react";

import { Link } from "../link";

import styles from "./tag.module.css";

export type TagProps = {
    children: ReactNode;
    /** Тег-ссылка. */
    href?: string;
    /** Переключаемый тег: состояние задаёт родитель. */
    pressed?: boolean;
    onPress?: () => void;
    /** Удаляемый тег: добавляет отдельную кнопку удаления. */
    onRemove?: () => void;
    /** Текст метки для доступного имени кнопки удаления, если children не строка. */
    label?: string;
    disabled?: boolean;
    /** Размер из кита: normal (36 px) или small (28 px). */
    size?: "normal" | "small";
    className?: string;
};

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
