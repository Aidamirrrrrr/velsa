import { Icon } from "@/shared/ui";

import { advantages } from "../config/content";
import styles from "./home.module.css";

/** Четыре преимущества под первым экраном. */
export function HomeAdvantages() {
    return (
        <section className={styles["home__advantages"]} aria-labelledby="home-advantages-title">
            <h2 id="home-advantages-title" className="u-visually-hidden">
                Преимущества Velsa
            </h2>
            <ul className={styles["home__advantages-list"]}>
                {advantages.map((item) => (
                    <li key={item.title} className={styles["home__advantage"]}>
                        <span className={styles["home__advantage-icon"]} aria-hidden="true">
                            <Icon name={item.icon} size={24} />
                        </span>
                        <h3 className={styles["home__advantage-title"]}>{item.title}</h3>
                        <p className={styles["home__advantage-text"]}>{item.text}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
}
