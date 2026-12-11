import { CallbackForm } from "@/features/callback-request";
import { contacts } from "@/shared/config";
import { Link } from "@/shared/ui";
import { ContentPageLayout } from "@/widgets/content-page";

import styles from "./b2bCollaborationPage.module.css";

export type B2bCollaborationPageProps = {
    path: "/partners" | "/designers";
    breadcrumb: string;
    heading: string;
    sectionHeading: string;
    paragraphs: readonly string[];
};

/** Общий серверный каркас страниц для оптовых клиентов и дизайнеров. */
export function B2bCollaborationPage({
    path,
    breadcrumb,
    heading,
    sectionHeading,
    paragraphs,
}: B2bCollaborationPageProps) {
    return (
        <ContentPageLayout
            breadcrumbs={[
                { href: "/", label: "Главная" },
                { href: path, label: breadcrumb },
            ]}
            heading={heading}
        >
            <div className={styles["b2b-collaboration-page__content"]}>
                <section
                    className={styles["b2b-collaboration-page__section"]}
                    aria-labelledby={`${path.slice(1)}-intro`}
                >
                    <h2
                        className={styles["b2b-collaboration-page__heading"]}
                        id={`${path.slice(1)}-intro`}
                    >
                        {sectionHeading}
                    </h2>
                    {paragraphs.map((paragraph) => (
                        <p className={styles["b2b-collaboration-page__text"]} key={paragraph}>
                            {paragraph}
                        </p>
                    ))}
                </section>

                <section
                    className={styles["b2b-collaboration-page__section"]}
                    aria-labelledby={`${path.slice(1)}-contacts`}
                >
                    <h2
                        className={styles["b2b-collaboration-page__heading"]}
                        id={`${path.slice(1)}-contacts`}
                    >
                        Связаться с Velsa
                    </h2>
                    <ul className={styles["b2b-collaboration-page__contacts"]}>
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
                </section>

                <section
                    className={styles["b2b-collaboration-page__form-section"]}
                    aria-labelledby={`${path.slice(1)}-request`}
                >
                    <h2
                        className={styles["b2b-collaboration-page__heading"]}
                        id={`${path.slice(1)}-request`}
                    >
                        Оставить заявку
                    </h2>
                    <p className={styles["b2b-collaboration-page__text"]}>
                        Укажите корпоративные контакты, чтобы обсудить ассортимент и формат
                        сотрудничества. Условия согласуются индивидуально.
                    </p>
                    <CallbackForm
                        source={path === "/partners" ? "partners" : "designers"}
                        withBusinessContacts
                    />
                </section>
            </div>
        </ContentPageLayout>
    );
}
