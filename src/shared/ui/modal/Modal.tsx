"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Modal({
    open,
    title,
    onClose,
    children,
    closeLabel = "Закрыть",
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    closeLabel?: string;
}) {
    const dialogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const previousFocus =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const dialog = dialogRef.current;
        const focusable = dialog?.querySelector<HTMLElement>(
            "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
        );
        focusable?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.stopPropagation();
                onClose();
            }
            if (event.key === "Tab" && dialog) {
                const items = [
                    ...dialog.querySelectorAll<HTMLElement>(
                        "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
                    ),
                ];
                if (items.length === 0) {
                    event.preventDefault();
                    return;
                }
                const first = items[0];
                const last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            previousFocus?.focus();
        };
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div
            className="ui-modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="ui-modal"
                tabIndex={-1}
            >
                <header className="ui-modal__header">
                    <h2>{title}</h2>
                    <button type="button" aria-label={closeLabel} onClick={onClose}>
                        ×
                    </button>
                </header>
                <div className="ui-modal__body">{children}</div>
            </div>
        </div>
    );
}
