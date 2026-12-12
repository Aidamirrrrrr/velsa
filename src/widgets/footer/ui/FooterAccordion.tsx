"use client";

import { Icon, SectionLink } from "@/shared/ui";

import type { FooterSection } from "../config/navigation";
import styles from "./footer.module.css";

/** Учитываем раскрытие до гидратации и закрытие соседнего раздела самим браузером. */
function syncExpanded(section: HTMLDetailsElement | null) {
    if (!section) return;
    section.querySelector("summary")?.setAttribute("aria-expanded", String(section.open));
}

/** Нативные разделы футера доступны с клавиатуры даже без JavaScript. */
export function FooterAccordion({ sections }: { sections: FooterSection[] }) {
    return (
        <nav className={styles.footer__accordion} aria-label="Разделы сайта">
            {sections.map((section) => {
                const panelId = `footer-section-${section.title.toLowerCase().replace(/\s+/g, "-")}`;

                // До гидратации браузер уже мог добавить open по действию покупателя.
                return (
                    <details
                        key={section.title}
                        name="footer-sections"
                        className={styles["footer__accordion-item"]}
                        suppressHydrationWarning
                        ref={syncExpanded}
                        onToggle={(event) => syncExpanded(event.currentTarget)}
                    >
                        <summary
                            role="button"
                            className={styles["footer__accordion-button"]}
                            aria-controls={panelId}
                        >
                            <h2 className={styles["footer__accordion-heading"]}>
                                {section.title}
                                <Icon
                                    name="arrow-chevron-down"
                                    className={styles["footer__accordion-icon"]}
                                />
                            </h2>
                        </summary>
                        <ul id={panelId} className={styles["footer__accordion-panel"]}>
                            {section.links.map((link) => (
                                <li key={link.href}>
                                    <SectionLink
                                        href={link.href}
                                        className={styles["footer__accordion-link"]}
                                    >
                                        {link.label}
                                    </SectionLink>
                                </li>
                            ))}
                        </ul>
                    </details>
                );
            })}
        </nav>
    );
}
