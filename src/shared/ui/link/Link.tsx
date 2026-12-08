import NextLink from "next/link";
import type { ComponentProps, ReactNode } from "react";

export type LinkProps = Omit<ComponentProps<typeof NextLink>, "className"> & {
    variant?: "primary" | "secondary";
    size?: "small" | "medium" | "normal" | "large";
    iconLeft?: ReactNode;
    iconRight?: ReactNode;
    className?: string;
};

export function Link({
    variant = "primary",
    size = "normal",
    iconLeft,
    iconRight,
    className,
    children,
    ...props
}: LinkProps) {
    return (
        <NextLink
            {...props}
            data-variant={variant}
            data-size={size}
            className={["ui-link", className].filter(Boolean).join(" ")}
        >
            {iconLeft && <span aria-hidden="true">{iconLeft}</span>}
            <span>{children}</span>
            {iconRight && <span aria-hidden="true">{iconRight}</span>}
        </NextLink>
    );
}
