import { CategoryTiles } from "@/entities/product";
import { CallbackForm } from "@/features/callback-request";
import { contacts } from "@/shared/config";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/shared/lib/breadcrumbJsonLd";
import { Breadcrumbs, Icon } from "@/shared/ui";
import { benefits, steps } from "../config/benefits";
import styles from "./b2bCollaborationPage.module.css";

export type B2bCollaborationPageProps = {
    path: "/partners" | "/designers";
    breadcrumb: string;
    heading: string;
    sectionHeading: string;
    paragraphs: readonly string[];
};

export function B2bCollaborationPage({
    path,
    breadcrumb,
    heading,
    sectionHeading,
    paragraphs,
}: B2bCollaborationPageProps) {
    const designers = path === "/designers";
    const phone = contacts.hasConfiguredPhone && <a href={contacts.phoneHref}>{contacts.phone}</a>;
    const crumbs = [
        { href: "/", label: "Главная" },
        ...(designers ? [{ href: "/partners", label: "Партнерам" }] : []),
        { href: path, label: breadcrumb },
    ];
    const request = (
        <section className={styles.b2b__request} aria-labelledby="request" id="consultation">
            <h2 id="request">Оставьте заявку, заполнив форму обратной связи</h2>
            <p>Форма для консультации и заказа матрасов или реализации проектов</p>
            <CallbackForm
                source={designers ? "designers" : "partners"}
                withCity
                withBusinessContacts
                secondaryAction={
                    (contacts.hasConfiguredPhone || contacts.hasEmail) && (
                        <a
                            className="ui-button"
                            data-variant="tertiary"
                            data-size="normal"
                            href={
                                contacts.hasConfiguredPhone
                                    ? contacts.phoneHref
                                    : contacts.emailHref
                            }
                        >
                            {contacts.hasConfiguredPhone ? "Позвонить" : "Написать письмо"}
                        </a>
                    )
                }
            />
        </section>
    );
    return (
        <article className={styles.b2b}>
            <div className={designers ? undefined : styles.b2b__light}>
                <div className={styles.b2b__container}>
                    <Breadcrumbs items={crumbs} />
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: serializeJsonLd(buildBreadcrumbJsonLd(crumbs)),
                        }}
                    />
                    <header className={styles.b2b__hero}>
                        <h1>{heading}</h1>
                        <p className={styles.b2b__lead}>{sectionHeading}</p>
                        {!designers && <p>{paragraphs.join(" ")}</p>}
                        <a className={styles.b2b__cta} href="#consultation">
                            Заказать консультацию <Icon name="arrow-up-right-25-4166" size={24} />
                        </a>
                    </header>
                </div>
            </div>
            <div className={styles.b2b__container}>
                {designers && request}
                <section aria-labelledby="benefits" className={styles.b2b__benefits}>
                    <h2 id="benefits">Преимущества работы с нами</h2>
                    <ul className={styles.b2b__grid}>
                        {benefits(designers).map(([icon, title, text]) => (
                            <li key={title}>
                                <span className={styles.b2b__badge}>
                                    <Icon name={icon} size={24} />
                                </span>
                                <h3>{title}</h3>
                                <p>{text}</p>
                            </li>
                        ))}
                    </ul>
                </section>
                {designers ? (
                    <section className={styles.b2b__contacts} aria-labelledby="contact">
                        <h2 id="contact">Связаться с нами</h2>
                        <div className={styles.b2b__columns}>
                            <aside>
                                <p>
                                    Обсудите проект с менеджером. Заполните форму
                                    {contacts.hasEmail ? " или напишите нам на почту" : ""}.
                                </p>
                                {phone}
                                {contacts.hasEmail && (
                                    <a href={contacts.emailHref}>{contacts.email}</a>
                                )}
                                <a href="/legal#details">Реквизиты продавца</a>
                                <a href="#consultation">Оставить заявку</a>
                            </aside>
                            <div>
                                {paragraphs.map((p) => (
                                    <p key={p}>{p}</p>
                                ))}
                            </div>
                        </div>
                    </section>
                ) : (
                    <>
                        <section className={styles.b2b__categories} aria-labelledby="categories">
                            <h2 id="categories">Категории товаров</h2>
                            <CategoryTiles />
                        </section>
                        <section className={styles.b2b__steps} aria-labelledby="steps">
                            <h2 id="steps">Как мы работаем</h2>
                            <ol className={styles.b2b__grid}>
                                {steps.map(([icon, title, text], index) => (
                                    <li key={title}>
                                        <Icon name={icon} size={32} />
                                        <h3>{title}</h3>
                                        <p>
                                            {index === 0 && phone ? (
                                                <>
                                                    Вы оставляете заявку или звоните по телефону:{" "}
                                                    {phone}
                                                </>
                                            ) : (
                                                text
                                            )}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </section>
                        {request}
                    </>
                )}
            </div>
        </article>
    );
}
