import type { CSSProperties } from "react";

import { iconRegistry, type IconName } from "./registry";
import styles from "./icon.module.css";

export type IconProps = {
    name: IconName;
    size?: 12 | 16 | 24 | 32 | 48;
    label?: string;
    className?: string;
};

type IconStyle = CSSProperties & {
    "--icon-src": string;
    "--icon-size": string;
};

/**
 * Монохромная иконка из каталога.
 * Рисуется маской и наследует цвет текста через `currentColor`,
 * поэтому её можно перекрашивать CSS-свойством `color`.
 */
export function Icon({ name, size = 24, label, className }: IconProps) {
    const icon = iconRegistry[name];
    const style: IconStyle = {
        "--icon-src": `url(${icon.src})`,
        "--icon-size": `${size}px`,
    };

    return (
        <span
            className={[styles["ui-icon"], className].filter(Boolean).join(" ")}
            style={style}
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        />
    );
}
