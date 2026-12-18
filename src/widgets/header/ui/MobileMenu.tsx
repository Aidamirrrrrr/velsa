"use client";

import NextLink from "next/link";
import { useCallback, useEffect, useState } from "react";

import { contacts, socialLinks } from "@/shared/config/site";
import { Icon, Modal, SectionLink } from "@/shared/ui";

import { catalogCategories, mobileSecondaryLinks } from "../config/navigation";
import { SearchForm } from "./SearchForm";
import styles from "./header.module.css";

/** Кнопка мобильного меню и диалог с навигацией. */
export function MobileMenu() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    const close = useCallback(() => setOpen(false), []);

    return (
        <>
            <button
                type="button"
                className={styles["header__menu-button"]}
                aria-label="Меню"
                aria-expanded={open}
                onClick={() => setOpen(true)}
            >
                <Icon name="action-menu" />
            </button>
            <Modal open={open} title="Меню" onClose={close}>
                <SearchForm id="mobile-site-search" />
                <nav aria-label="Мобильная навигация" className={styles["header__mobile-nav"]}>
                    <p className={styles["header__mobile-heading"]}>Каталог</p>
                    <ul className={styles["header__mobile-list"]}>
                        {catalogCategories.map((category) => (
                            <li key={category.href}>
                                <NextLink
                                    href={category.href}
                                    className={styles["header__mobile-link"]}
                                    onClick={close}
                                >
                                    {category.label}
                                    <Icon name="arrow-chevron-right-2" size={16} />
                                </NextLink>
                            </li>
                        ))}
                    </ul>
                    <hr className={styles["header__mobile-divider"]} />
                    <ul className={styles["header__mobile-list"]}>
                        {mobileSecondaryLinks.map((link) => (
                            <li key={link.href}>
                                <SectionLink
                                    href={link.href}
                                    className={styles["header__mobile-link"]}
                                    onClick={close}
                                >
                                    {link.label}
                                </SectionLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className={styles["header__mobile-contacts"]}>
                    <a className={styles["header__mobile-phone"]} href={contacts.phoneHref}>
                        <Icon
                            name={
                                contacts.hasPhone
                                    ? "action-phone"
                                    : contacts.hasEmail
                                      ? "other-mail"
                                      : "action-user-check"
                            }
                            size={16}
                        />
                        {contacts.phone}
                    </a>
                    <ul className={styles["header__mobile-socials"]}>
                        {socialLinks.map((social) => (
                            <li key={social.label}>
                                <a
                                    className={styles["header__mobile-social"]}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <Icon name={social.icon} size={16} />
                                    {social.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                    <NextLink
                        href="/login"
                        className={styles["header__mobile-login"]}
                        onClick={close}
                    >
                        <Icon name="action-person-user-outline" size={16} />
                        Вход или регистрация
                    </NextLink>
                </div>
            </Modal>
        </>
    );
}
