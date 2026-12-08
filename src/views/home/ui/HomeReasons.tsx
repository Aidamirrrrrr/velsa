import { Icon } from "@/shared/ui";

import { reasons } from "../config/content";
import styles from "./home.module.css";

/** Блок «Выбирайте матрасы Velsa» из восьми пунктов. */
export function HomeReasons() {
    return (
        <section className={styles["home__reasons"]} aria-labelledby="home-reasons-title">
            <h2 id="home-reasons-title" className={styles["home__section-title"]}>
                {reasons.title}
            </h2>
            <ul className={styles["home__reasons-list"]}>
                {reasons.items.map((item) => (
                    <li key={item.title} className={styles["home__reason"]}>
                        <span className={styles["home__reason-icon"]} aria-hidden="true">
                            <Icon name={item.icon} size={16} />
                        </span>
                        <div className={styles["home__reason-body"]}>
                            <h3 className={styles["home__reason-title"]}>{item.title}</h3>
                            <p className={styles["home__reason-text"]}>{item.text}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
