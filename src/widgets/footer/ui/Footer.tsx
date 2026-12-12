import NextLink from "next/link";

import { contacts, socialLinks } from "@/shared/config/site";
import { CONTACTS_PATH } from "@/shared/config/supportPath";
import { Icon, Logo, SectionLink } from "@/shared/ui";

import { footerSections, legalLinks } from "../config/navigation";
import { FooterAccordion } from "./FooterAccordion";
import styles from "./footer.module.css";

function SocialList({ className, iconSize = 24 }: { className: string; iconSize?: 16 | 24 }) {
    return (
        <ul className={className}>
            {socialLinks.map((social) => (
                <li key={social.label}>
                    <a
                        className={styles.footer__social}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.label}
                    >
                        <Icon name={social.icon} size={iconSize} />
                    </a>
                </li>
            ))}
        </ul>
    );
}

/** Футер сайта: разделы, контакты, соцсети и юридическая строка. */
export function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={styles.footer__container}>
                <div className={styles.footer__top}>
                    <FooterAccordion sections={footerSections} />
                    <nav aria-label="Разделы сайта" className={styles.footer__columns}>
                        <div className={styles["footer__column-list"]}>
                            {footerSections.map((section) => (
                                <div key={section.title} className={styles.footer__column}>
                                    <h2 className={styles.footer__heading}>{section.title}</h2>
                                    <ul className={styles.footer__links}>
                                        {section.links.map((link) => (
                                            <li key={link.href}>
                                                <SectionLink
                                                    href={link.href}
                                                    className={styles.footer__link}
                                                >
                                                    {link.label}
                                                </SectionLink>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                        <SocialList className={styles.footer__socials} />
                    </nav>
                    <div className={styles.footer__contacts}>
                        <NextLink
                            href="/"
                            className={styles.footer__logo}
                            aria-label="Velsa — на главную"
                        >
                            <Logo />
                        </NextLink>
                        <hr className={styles.footer__divider} />
                        <div className={styles["footer__contact-block"]}>
                            <p className={styles["footer__contact-heading"]}>
                                {contacts.hasPhone && contacts.hasEmail
                                    ? "Напишите или позвоните нам"
                                    : contacts.hasPhone
                                      ? "Позвоните нам"
                                      : contacts.hasEmail
                                        ? "Напишите нам"
                                        : "Контакты"}
                            </p>
                            <p className={styles["footer__contact-text"]}>
                                {contacts.hasPhone || contacts.hasEmail
                                    ? "Консультанты Velsa готовы ответить на любой ваш вопрос."
                                    : "Каналы связи пока не опубликованы."}{" "}
                                <br />
                                {contacts.hasPhone && "Тел.: "}
                                <a
                                    href={contacts.phoneHref}
                                    className={styles["footer__contact-phone"]}
                                >
                                    {contacts.hasPhone ? contacts.phone : contacts.email}
                                </a>
                            </p>
                        </div>
                        <SocialList
                            iconSize={16}
                            className={`${styles.footer__socials} ${styles["footer__socials--mobile"]}`}
                        />
                        <div className={styles["footer__contact-buttons"]}>
                            <SectionLink
                                href={CONTACTS_PATH}
                                className={styles["footer__contact-button"]}
                            >
                                Консультация
                                <Icon name="social-max" size={16} />
                            </SectionLink>
                            {contacts.hasEmail && (
                                <a
                                    href={contacts.emailHref}
                                    className={styles["footer__contact-button"]}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Написать письмо
                                    <Icon name="other-mail" size={16} />
                                </a>
                            )}
                        </div>
                    </div>
                </div>
                <div className={styles.footer__legal}>
                    <p className={styles.footer__copyright}>© 2026 Velsa</p>
                    <ul className={styles["footer__legal-list"]}>
                        {legalLinks.map((link) => (
                            <li key={link.href}>
                                <NextLink href={link.href} className={styles["footer__legal-link"]}>
                                    {link.label}
                                </NextLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </footer>
    );
}
