import NextLink from "next/link";

import { contacts } from "@/shared/config/site";
import { Icon, Logo, SectionLink } from "@/shared/ui";

import { topLinks } from "../config/navigation";
import { ActionLink } from "./ActionLink";
import { CompareLink } from "./CompareLink";
import { CartLink } from "./CartLink";
import { CatalogMenu } from "./CatalogMenu";
import { MobileMenu } from "./MobileMenu";
import { SearchForm } from "./SearchForm";
import styles from "./header.module.css";

const container = styles.header__container;

/** Шапка сайта: верхняя полоса, полная и компактная версии. */
export function Header() {
    return (
        <header className={styles.header}>
            <div className={styles["header__top-bar"]}>
                <div className={`${container} ${styles["header__container--top"]}`}>
                    <nav aria-label="Информация о магазине" className={styles["header__top-nav"]}>
                        <ul className={styles["header__top-list"]}>
                            {topLinks.map((link) => (
                                <li key={link.href}>
                                    <SectionLink
                                        href={link.href}
                                        className={styles["header__top-link"]}
                                    >
                                        {link.label}
                                        {link.expandable && (
                                            <Icon name="arrow-chevron-down" size={16} />
                                        )}
                                    </SectionLink>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <div className={styles.header__contacts}>
                        {(contacts.hasEmail || !contacts.hasPhone) && (
                            <a href={contacts.emailHref} className={styles.header__contact}>
                                {contacts.email}
                            </a>
                        )}
                        {contacts.hasPhone && (
                            <>
                                {contacts.hasEmail && (
                                    <span className={styles.header__divider} aria-hidden="true" />
                                )}
                                <a href={contacts.phoneHref} className={styles.header__contact}>
                                    {contacts.phone}
                                </a>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles["header__main-bar"]}>
                <div className={`${container} ${styles["header__container--main"]}`}>
                    <NextLink
                        href="/"
                        className={styles.header__logo}
                        aria-label="Velsa — на главную"
                    >
                        <Logo />
                    </NextLink>
                    <CatalogMenu />
                    <SearchForm />
                    <nav aria-label="Действия пользователя" className={styles.header__actions}>
                        <ActionLink
                            href="/favorites"
                            label="Избранное"
                            icon="action-heart-outline"
                        />
                        <CompareLink />
                        <CartLink />
                        <ActionLink href="/login" label="Войти" icon="action-person-user-outline" />
                    </nav>
                </div>
            </div>

            <div className={styles["header__compact-bar"]}>
                <div className={`${container} ${styles["header__container--compact"]}`}>
                    <NextLink
                        href="/"
                        className={styles["header__compact-logo"]}
                        aria-label="Velsa — на главную"
                    >
                        <Logo />
                    </NextLink>
                    <div className={styles["header__compact-actions"]}>
                        <ActionLink
                            href="/favorites"
                            label="Избранное"
                            icon="action-heart-outline"
                            compact
                        />
                        <CompareLink compact />
                        <CartLink compact />
                        <MobileMenu />
                    </div>
                </div>
            </div>
        </header>
    );
}
