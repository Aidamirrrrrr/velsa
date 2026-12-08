import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "tertiary";
    size?: "small" | "normal" | "large";
    iconLeft?: ReactNode;
    iconRight?: ReactNode;
    iconOnly?: boolean;
};

export function Button({
    variant = "primary",
    size = "normal",
    iconLeft,
    iconRight,
    iconOnly = false,
    className,
    type = "button",
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            {...props}
            type={type}
            data-variant={variant}
            data-size={size}
            data-icon-only={iconOnly || undefined}
            className={["ui-button", className].filter(Boolean).join(" ")}
        >
            {iconLeft && (
                <span className="ui-button__icon" aria-hidden="true">
                    {iconLeft}
                </span>
            )}
            {!iconOnly && <span>{children}</span>}
            {iconRight && (
                <span className="ui-button__icon" aria-hidden="true">
                    {iconRight}
                </span>
            )}
            {iconOnly && children}
        </button>
    );
}
