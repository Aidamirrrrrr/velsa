import Image from "next/image";

import { CallbackForm } from "@/features/callback-request";
import { contacts } from "@/shared/config";

import styles from "./CatalogCategoryPage.module.css";

/**
 * Блок консультации: телефон и форма обратного звонка.
 * Форма работает как server action и не требует отдельного API-маршрута.
 */
export function ConsultationSection() {
    return (
        <section className={styles.catalog__consultation} aria-labelledby="consultation-title">
            <div className={styles.catalog__consultationMedia}>
                <Image
                    src="/images/catalog/consultation.jpg"
                    alt="Спальня с матрасом Velsa"
                    fill
                    sizes="(max-width: 1023px) 100vw, 50vw"
                    className={styles.catalog__consultationImage}
                />
            </div>
            <div className={styles.catalog__consultationPanel}>
                <div className={styles.catalog__consultationHeading}>
                    <h2 className={styles.catalog__consultationTitle} id="consultation-title">
                        Есть вопросы?
                    </h2>
                    <p className={styles.catalog__consultationLead}>
                        {contacts.hasPhone
                            ? "Позвоните нам по телефону: "
                            : contacts.hasEmail
                              ? "Напишите нам: "
                              : ""}
                        <a className={styles.catalog__phone} href={contacts.phoneHref}>
                            {contacts.hasPhone ? contacts.phone : contacts.email}
                        </a>
                    </p>
                </div>
                <p className={styles.catalog__consultationText}>
                    Или оставьте свой номер телефона и наш специалист вам перезвонит:
                </p>
                <CallbackForm />
            </div>
        </section>
    );
}
