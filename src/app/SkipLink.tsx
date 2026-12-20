"use client";

import type { MouseEvent } from "react";

function skipToContent(event: MouseEvent<HTMLAnchorElement>) {
    // На оформлении фрагмент адреса хранит выбор товаров. Якорь #main сотрёт его.
    if (
        window.location.pathname !== "/checkout" ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
    )
        return;

    const main = document.getElementById("main");
    if (!main) return;

    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView();
}

export function SkipLink() {
    return (
        <a className="app-skip-link" href="#main" onClick={skipToContent}>
            К содержимому
        </a>
    );
}
