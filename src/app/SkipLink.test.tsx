import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SkipLink } from "./SkipLink";

afterEach(() => {
    window.history.replaceState(null, "", "/");
});

it.each([
    { path: "/checkout#selected=items", metaKey: false, handled: true },
    { path: "/checkout#selected=items", metaKey: true, handled: false },
    { path: "/catalog/mattresses", metaKey: false, handled: false },
])("переход к содержимому: $path, Command: $metaKey", ({ path, metaKey, handled }) => {
    window.history.replaceState(null, "", path);
    const onClick = vi.fn();
    render(
        <div
            onClick={(event) => {
                onClick(event.defaultPrevented);
                // Не запускаем настоящую навигацию в jsdom.
                event.preventDefault();
            }}
        >
            <SkipLink />
            <main id="main" tabIndex={-1} />
        </div>,
    );
    const main = screen.getByRole("main");
    main.scrollIntoView = vi.fn();
    fireEvent.click(screen.getByRole("link", { name: "К содержимому" }), { metaKey });
    expect(onClick).toHaveBeenCalledWith(handled);
    expect(main.scrollIntoView).toHaveBeenCalledTimes(handled ? 1 : 0);
    expect(document.activeElement === main).toBe(handled);
});
