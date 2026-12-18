import Image from "next/image";

import { CallbackForm } from "@/features/callback-request";
import { contacts } from "@/shared/config";
import { Icon } from "@/shared/ui";

import styles from "./home.module.css";

const IMAGE_SRC = "/images/home/mattress-picker.webp";

/**
 * Секция подбора матраса с формой обратного звонка.
 * Форма общая с каталогом; источник `home` отличает заявки с главной.
 */
export function HomeMattressPicker() {
    return (
        <section className={styles["home__picker"]} aria-labelledby="mattress-picker-title">
            <div className={styles["home__picker-media"]}>
                <Image
                    src={IMAGE_SRC}
                    alt="Спальня с матрасом Velsa"
                    fill
                    sizes="(max-width: 1023px) 100vw, 50vw"
                    className={styles["home__picker-image"]}
                />
            </div>
            <div className={styles["home__picker-panel"]}>
                <div className={styles["home__picker-heading"]}>
                    <h2 className={styles["home__picker-title"]} id="mattress-picker-title">
                        Не знаете, какой матрас выбрать?
                    </h2>
                    <p className={styles["home__picker-lead"]}>
                        {contacts.hasPhone
                            ? "Позвоните"
                            : contacts.hasEmail
                              ? "Напишите"
                              : "Обратитесь к"}{" "}
                        нам или заполните форму ниже для обратного звонка. Поможем подобрать
                        подходящий матрас под вашу кровать, вес и любимую жёсткость за пять минут. А
                        если у вас нестандартный размер — изготовим матрас под заказ.
                    </p>
                </div>
                <CallbackForm
                    source="home"
                    withCity
                    secondaryAction={
                        <a
                            className={["ui-button", styles["home__picker-call"]].join(" ")}
                            href={contacts.phoneHref}
                            data-variant="tertiary"
                        >
                            <span className="ui-button__icon" aria-hidden="true">
                                <Icon
                                    name={contacts.hasPhone ? "action-phone" : "other-mail"}
                                    size={24}
                                />
                            </span>
                            <span>{contacts.hasPhone ? "Позвонить нам" : contacts.phone}</span>
                        </a>
                    }
                />
            </div>
        </section>
    );
}
