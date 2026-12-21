"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";

export function Modal({
    open,
    title,
    onClose,
    children,
    closeLabel = "Закрыть",
    returnFocusRef,
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    closeLabel?: string;
    /** Для диалогов, открывающихся после асинхронного запроса. */
    returnFocusRef?: RefObject<HTMLElement | null>;
}) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const dismiss = useEffectEvent(() => onClose());

    useEffect(() => {
        if (!open) return;
        const previousFocus =
            returnFocusRef?.current ??
            (document.activeElement instanceof HTMLElement ? document.activeElement : null);
        const dialog = dialogRef.current;
        const focusable = dialog?.querySelector<HTMLElement>(
            "button:not(:disabled), a[href], input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1']):not(:disabled)",
        );
        focusable?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.stopPropagation();
                dismiss();
            }
            if (event.key === "Tab" && dialog) {
                const items = [
                    ...dialog.querySelectorAll<HTMLElement>(
                        "button:not(:disabled), a[href], input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1']):not(:disabled)",
                    ),
                ];
                if (items.length === 0) {
                    event.preventDefault();
                    return;
                }
                const first = items[0];
                const last = items[items.length - 1];
                const active = document.activeElement;
                if (active === dialog || !dialog.contains(active) || active?.matches(":disabled")) {
                    event.preventDefault();
                    (event.shiftKey ? last : first).focus();
                } else if (event.shiftKey && active === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && active === last) {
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
    }, [open, returnFocusRef]);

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
