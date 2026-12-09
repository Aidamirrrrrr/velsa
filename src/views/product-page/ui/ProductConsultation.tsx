import { CallbackForm } from "@/features/callback-request";
import { contacts } from "@/shared/config";

import styles from "./ProductPage.module.css";

/** Консультация на странице товара: телефон и форма обратного звонка. */
export function ProductConsultation() {
    return (
        <section
            className={styles["consultation"]}
            id="consultation"
            aria-labelledby="consultation-title"
        >
            <div className={styles["consultation__panel"]}>
                <div className={styles["consultation__heading"]}>
                    <h2 className={styles["consultation__title"]} id="consultation-title">
                        Нужна помощь в выборе матраса?
                    </h2>
                    <p className={styles["consultation__lead"]}>
                        Позвоните нам по телефону:{" "}
                        <a className={styles["consultation__phone"]} href={contacts.phoneHref}>
                            {contacts.phone}
                        </a>
                    </p>
                </div>
                <p className={styles["consultation__text"]}>
                    Или оставьте свой номер телефона и наш специалист вам перезвонит:
                </p>
                <CallbackForm source="product" />
                <p className={styles["consultation__policy"]}>
                    Нажимая «Отправить», вы соглашаетесь с{" "}
                    <a href="/privacy">политикой конфиденциальности</a>.
                </p>
            </div>
        </section>
    );
}
