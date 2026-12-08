import { aboutContent } from "../config/content";
import styles from "./home.module.css";

/** SEO-текст о компании. */
export function HomeAbout() {
    return (
        <section className={styles["home__about"]} aria-labelledby="home-about-title">
            <h2 id="home-about-title" className={styles["home__section-title"]}>
                {aboutContent.title}
            </h2>
            <div className={styles["home__about-text"]}>
                {aboutContent.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                ))}
            </div>
        </section>
    );
}
