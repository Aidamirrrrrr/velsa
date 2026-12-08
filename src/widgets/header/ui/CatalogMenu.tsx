"use client";

import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/shared/ui";

import { catalogCategories } from "../config/navigation";
import styles from "./header.module.css";

const menuId = "catalog-menu";

/** Кнопка «Каталог» с панелью категорий. */
export function CatalogMenu() {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            setOpen(false);
            buttonRef.current?.focus();
        }

        function handlePointerDown(event: MouseEvent) {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handlePointerDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handlePointerDown);
        };
    }, [open]);

    return (
        <div className={styles.header__catalog} ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={styles["header__catalog-button"]}
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() => setOpen((value) => !value)}
            >
                <Icon name="action-menu" loading="eager" />
                <span>Каталог</span>
            </button>
            {open && (
                <div id={menuId} className={styles["header__catalog-panel"]}>
                    <ul className={styles["header__catalog-list"]}>
                        {catalogCategories.map((category) => (
                            <li key={category.href}>
                                <NextLink
                                    href={category.href}
                                    className={styles["header__catalog-link"]}
                                    onClick={() => setOpen(false)}
                                >
                                    {category.label}
                                    <Icon name="arrow-chevron-right-2" size={16} />
                                </NextLink>
                            </li>
                        ))}
                    </ul>
                    <NextLink
                        href="/catalog"
                        className={styles["header__catalog-all"]}
                        onClick={() => setOpen(false)}
                    >
                        Смотреть весь каталог
                    </NextLink>
                </div>
            )}
        </div>
    );
}
