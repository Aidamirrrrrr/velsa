import Image from "next/image";

import { iconRegistry, type IconName } from "./registry";

export type IconProps = {
    name: IconName;
    size?: 16 | 24 | 32 | 48;
    label?: string;
    className?: string;
};

export function Icon({ name, size = 24, label, className }: IconProps) {
    const icon = iconRegistry[name];
    return (
        <Image
            src={icon.src}
            width={size}
            height={size}
            alt={label ?? ""}
            aria-hidden={label ? undefined : true}
            className={className}
            loading="lazy"
            unoptimized
        />
    );
}
