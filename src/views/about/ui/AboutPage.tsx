import Image from "next/image";

import { Icon, Link } from "@/shared/ui";
import { ContentPageLayout } from "@/widgets/content-page";

import { aboutContent } from "../config/content";

import styles from "./aboutPage.module.css";

const breadcrumbs = [
    { href: "/", label: "Главная" },
    { href: "/about", label: "О компании" },
];

/**
 * Страница «О компании» по макету `1787:202866`: производство, качество,
 * видео, карта и контакты. Контент статический и рендерится на сервере.
 */
export function AboutPage() {
    const { production, quality, video, map, contacts } = aboutContent;

    return (
        <ContentPageLayout breadcrumbs={breadcrumbs} heading={aboutContent.hero} headingSize="hero">
            <div className={styles["about-page__content"]}>
                <section className={styles["about-page__intro"]} aria-labelledby="about-production">
                    <div className={styles["about-page__intro-text"]}>
                        <h2 className={styles["about-page__section-title"]} id="about-production">
                            {production.title}
                        </h2>
                        <div className={styles["about-page__intro-copy"]}>
                            <p className={styles["about-page__lead"]}>{production.lead}</p>
                            <p className={styles["about-page__text"]}>{production.body}</p>
                        </div>
                    </div>
                    <div className={styles["about-page__intro-media"]}>
                        <Image
                            className={styles["about-page__intro-image"]}
                            src={production.image.src}
                            alt={production.image.alt}
                            width={production.image.width}
                            height={production.image.height}
                            sizes="(max-width: 1023px) 100vw, 855px"
                            preload
                        />
                    </div>
                </section>

                <section
                    className={styles["about-page__section--quality"]}
                    aria-labelledby="about-quality"
                >
                    <div className={styles["about-page__heading-group"]}>
                        <h2 className={styles["about-page__section-title"]} id="about-quality">
                            {quality.title}
                        </h2>
                        <p className={styles["about-page__text"]}>{quality.text}</p>
                    </div>
                    <details className={styles["about-page__certificates"]}>
                        <summary className={styles["about-page__certificates-summary"]}>
                            <span>{quality.certificates.label}</span>
                            <Icon name="other-file-text" size={16} />
                        </summary>
                        <p className={styles["about-page__certificates-hint"]}>
                            {quality.certificates.hint}{" "}
                            {quality.certificates.hasEmail ? (
                                <Link
                                    className={styles["about-page__certificates-link"]}
                                    href={quality.certificates.emailHref}
                                    size="medium"
                                >
                                    {quality.certificates.emailLabel}
                                </Link>
                            ) : (
                                "Контакты для запроса пока не опубликованы."
                            )}
                        </p>
                    </details>
                </section>

                <section
                    className={styles["about-page__section--video"]}
                    aria-labelledby="about-video"
                >
                    <div className={styles["about-page__heading-group"]}>
                        <h2 className={styles["about-page__section-title"]} id="about-video">
                            {video.title}
                        </h2>
                        <p className={styles["about-page__text"]}>{video.text}</p>
                    </div>
                    <div className={styles["about-page__media"]}>
                        <div className={styles["about-page__poster"]}>
                            <Image
                                className={styles["about-page__poster-image"]}
                                src={video.poster.src}
                                alt={video.poster.alt}
                                width={video.poster.width}
                                height={video.poster.height}
                                sizes="(max-width: 1439px) 100vw, 1408px"
                            />
                        </div>
                        <ul className={styles["about-page__video-list"]}>
                            {video.items.map((item, index) => (
                                <li className={styles["about-page__video-item"]} key={index}>
                                    <div
                                        className={styles["about-page__video-thumb"]}
                                        aria-hidden="true"
                                    />
                                    <span className={styles["about-page__video-title"]}>
                                        {item.title}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className={styles["about-page__map-section"]} aria-labelledby="about-map">
                    <h2 className={styles["about-page__section-title"]} id="about-map">
                        {map.title}
                    </h2>
                    <div className={styles["about-page__map"]} role="img" aria-label={map.label} />
                </section>

                <section
                    className={styles["about-page__contacts-section"]}
                    aria-labelledby="about-contacts"
                >
                    <h2
                        className={styles["about-page__contacts-title"]}
                        id="about-contacts"
                        tabIndex={-1}
                    >
                        {contacts.title}
                    </h2>
                    <div className={styles["about-page__contacts"]}>
                        <div className={styles["about-page__address"]}>
                            <div className={styles["about-page__address-group"]}>
                                <h3 className={styles["about-page__department-title"]}>
                                    {contacts.address.title}
                                </h3>
                                <p className={styles["about-page__text"]}>
                                    {contacts.address.value}
                                </p>
                            </div>
                            <div className={styles["about-page__address-group"]}>
                                <h3 className={styles["about-page__department-title"]}>
                                    {contacts.schedule.title}
                                </h3>
                                <div className={styles["about-page__schedule"]}>
                                    {contacts.schedule.lines.map((line) => (
                                        <p className={styles["about-page__text"]} key={line}>
                                            {line}
                                        </p>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className={styles["about-page__departments"]}>
                            {contacts.departments.map((department) => (
                                <div
                                    className={styles["about-page__department"]}
                                    key={department.title}
                                >
                                    <h3 className={styles["about-page__department-title"]}>
                                        {department.title}
                                    </h3>
                                    {!department.links.length && (
                                        <p>Контакты отдела пока не опубликованы.</p>
                                    )}
                                    <ul className={styles["about-page__links"]}>
                                        {department.links.map((link) => (
                                            <li key={`${link.href}-${link.label}`}>
                                                <Link
                                                    className={styles["about-page__contact-link"]}
                                                    href={link.href}
                                                    variant="secondary"
                                                    size="medium"
                                                    iconLeft={<Icon name={link.icon} size={16} />}
                                                >
                                                    {link.label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </ContentPageLayout>
    );
}
