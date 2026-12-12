import Image from "next/image";
import NextLink from "next/link";

import { CallbackForm } from "@/features/callback-request";
import { contacts } from "@/shared/config";
import { Icon, Link } from "@/shared/ui";
import { ContentPageLayout } from "@/widgets/content-page";

import type { B2bPageContent } from "../model/types";

import styles from "./b2bCollaborationPage.module.css";

export type B2bCollaborationPageProps = B2bPageContent;

/** Общий серверный каркас страниц для оптовых клиентов и дизайнеров. */
export function B2bCollaborationPage({
    path,
    breadcrumb,
    heading,
    lead,
    intro,
    ctaLabel,
    formPlacement,
    advantages,
    categories,
    steps,
    contactSection,
}: B2bCollaborationPageProps) {
    const slug = path.slice(1);
    const formId = `${slug}-request`;

    const form = (
        <section
            className={styles["b2b-collaboration-page__form"]}
            aria-labelledby={`${formId}-title`}
            id={formId}
            key="form"
        >
            <h2 className={styles["b2b-collaboration-page__section-title"]} id={`${formId}-title`}>
                Оставьте заявку заполнив форму обратной связи
            </h2>
            <p className={styles["b2b-collaboration-page__form-note"]}>
                Форма для консультации/заказов на матрасы или реализацию проектов
            </p>
            <div className={styles["b2b-collaboration-page__form-body"]}>
                <CallbackForm
                    source={path === "/partners" ? "partners" : "designers"}
                    withBusinessContacts
                    withCity
                />
            </div>
        </section>
    );

    return (
        <ContentPageLayout
            breadcrumbs={[
                { href: "/", label: "Главная" },
                { href: path, label: breadcrumb },
            ]}
            heading={heading}
            headingSize="hero"
            centered
        >
            <div className={styles["b2b-collaboration-page"]}>
                <section className={styles["b2b-collaboration-page__hero"]}>
                    <p className={styles["b2b-collaboration-page__lead"]}>
                        {lead.map((line) => (
                            <span key={line}>{line}</span>
                        ))}
                    </p>
                    {intro && <p className={styles["b2b-collaboration-page__intro"]}>{intro}</p>}
                    <NextLink
                        href={`#${formId}`}
                        className="ui-button"
                        data-variant="primary"
                        data-size="large"
                    >
                        <span>{ctaLabel}</span>
                        <span className="ui-button__icon" aria-hidden="true">
                            <Icon name="arrow-up-right-25-4166" size={16} />
                        </span>
                    </NextLink>
                </section>

                {formPlacement === "after-hero" && form}

                <section
                    className={styles["b2b-collaboration-page__section"]}
                    aria-labelledby={`${slug}-advantages`}
                >
                    <h2
                        className={styles["b2b-collaboration-page__section-title"]}
                        id={`${slug}-advantages`}
                    >
                        Преимущества работы с нами
                    </h2>
                    <ul className={styles["b2b-collaboration-page__advantages"]}>
                        {advantages.map((advantage) => (
                            <li
                                className={styles["b2b-collaboration-page__advantage"]}
                                key={advantage.title}
                            >
                                <span className={styles["b2b-collaboration-page__badge"]}>
                                    <Icon name={advantage.icon} size={24} />
                                </span>
                                <h3 className={styles["b2b-collaboration-page__item-title"]}>
                                    {advantage.title}
                                </h3>
                                <p className={styles["b2b-collaboration-page__item-text"]}>
                                    {advantage.text}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>

                {categories && (
                    <section
                        className={styles["b2b-collaboration-page__section"]}
                        aria-labelledby={`${slug}-categories`}
                    >
                        <h2
                            className={styles["b2b-collaboration-page__section-title"]}
                            id={`${slug}-categories`}
                        >
                            Категории товаров
                        </h2>
                        <ul className={styles["b2b-collaboration-page__categories"]}>
                            {categories.map((category) => (
                                <li key={category.href}>
                                    <Link
                                        href={category.href}
                                        variant="secondary"
                                        className={styles["b2b-collaboration-page__category"]}
                                    >
                                        <Image
                                            src={category.image}
                                            alt=""
                                            width={600}
                                            height={400}
                                            sizes="(max-width: 767px) 100vw, 33vw"
                                            className={
                                                styles["b2b-collaboration-page__category-image"]
                                            }
                                        />
                                        <span
                                            className={
                                                styles["b2b-collaboration-page__category-title"]
                                            }
                                        >
                                            {category.title}
                                        </span>
                                        <span
                                            className={
                                                styles["b2b-collaboration-page__category-arrow"]
                                            }
                                            aria-hidden="true"
                                        >
                                            <Icon name="arrow-chevron-right-2" size={16} />
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {steps && (
                    <section
                        className={styles["b2b-collaboration-page__section"]}
                        aria-labelledby={`${slug}-steps`}
                    >
                        <h2
                            className={styles["b2b-collaboration-page__section-title"]}
                            id={`${slug}-steps`}
                        >
                            Как мы работаем
                        </h2>
                        <ol className={styles["b2b-collaboration-page__steps"]}>
                            {steps.map((step) => (
                                <li
                                    className={styles["b2b-collaboration-page__step"]}
                                    key={step.title}
                                >
                                    <Icon name={step.icon} size={32} />
                                    <h3 className={styles["b2b-collaboration-page__item-title"]}>
                                        {step.title}
                                    </h3>
                                    <p className={styles["b2b-collaboration-page__item-text"]}>
                                        {step.text}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}

                {formPlacement === "last" && form}

                {contactSection && (
                    <section
                        className={styles["b2b-collaboration-page__contact-section"]}
                        aria-labelledby={`${slug}-contacts`}
                    >
                        <h2
                            className={styles["b2b-collaboration-page__contacts-title"]}
                            id={`${slug}-contacts`}
                        >
                            Связаться с нами
                        </h2>
                        <div className={styles["b2b-collaboration-page__contacts-layout"]}>
                            <div className={styles["b2b-collaboration-page__contact-card"]}>
                                <p>{contactSection.intro}</p>
                                <ul className={styles["b2b-collaboration-page__contact-list"]}>
                                    <li>
                                        <Link href={contacts.phoneHref} size="medium">
                                            {contacts.phone}
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href={contacts.emailHref} size="medium">
                                            {contacts.email}
                                        </Link>
                                    </li>
                                </ul>
                                <p>
                                    <strong>Режим работы:</strong>
                                    <br />С понедельника по пятницу с 8:00 до 18:00
                                </p>
                            </div>
                            <div className={styles["b2b-collaboration-page__description"]}>
                                {contactSection.paragraphs.map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {!contactSection && (
                    <p className={styles["b2b-collaboration-page__contacts-line"]}>
                        Телефон:{" "}
                        <Link href={contacts.phoneHref} size="medium">
                            {contacts.phone}
                        </Link>
                        , email:{" "}
                        <Link href={contacts.emailHref} size="medium">
                            {contacts.email}
                        </Link>
                    </p>
                )}
            </div>
        </ContentPageLayout>
    );
}
