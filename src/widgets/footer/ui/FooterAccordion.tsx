"use client";

import NextLink from "next/link";
import { useState } from "react";

import { Icon } from "@/shared/ui";

import type { FooterSection } from "../config/navigation";
import styles from "./footer.module.css";

/** Аккордеон разделов футера для ширины меньше 1024 px. */
export function FooterAccordion({ sections }: { sections: FooterSection[] }) {
    const [openTitle, setOpenTitle] = useState<string | null>(null);

    return (
        <div className={styles.footer__accordion}>
            {sections.map((section) => {
                const open = openTitle === section.title;
                const panelId = `footer-section-${section.title
                    .toLowerCase()
                    .replace(/\s+/g, "-")}`;

                return (
                    <div key={section.title} className={styles["footer__accordion-item"]}>
                        <h2 className={styles["footer__accordion-heading"]}>
                            <button
                                type="button"
                                className={styles["footer__accordion-button"]}
                                aria-expanded={open}
                                aria-controls={panelId}
                                onClick={() => setOpenTitle(open ? null : section.title)}
                            >
                                {section.title}
                                <Icon
                                    name={open ? "arrow-chevron-up" : "arrow-chevron-down"}
                                    className={styles["footer__accordion-icon"]}
                                />
                            </button>
                        </h2>
                        <ul
                            id={panelId}
                            className={styles["footer__accordion-panel"]}
                            hidden={!open}
                        >
                            {section.links.map((link) => (
                                <li key={link.href}>
                                    <NextLink
                                        href={link.href}
                                        className={styles["footer__accordion-link"]}
                                    >
                                        {link.label}
                                    </NextLink>
                                </li>
                            ))}
                        </ul>
                    </div>
                );
            })}
        </div>
    );
}
