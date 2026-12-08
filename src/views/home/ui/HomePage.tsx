import { HomeAbout } from "./HomeAbout";
import { HomeAdvantages } from "./HomeAdvantages";
import { HomeCategories } from "./HomeCategories";
import { HomeHero } from "./HomeHero";
import { HomeReasons } from "./HomeReasons";
import styles from "./home.module.css";

/**
 * Главная страница по макету `Главная` (`1761:95460`).
 * Карусели хитов и новинок (#84) и форма подбора матраса (#85) добавляются отдельными задачами.
 */
export function HomePage() {
    return (
        <div className={styles.home}>
            <div className={styles["home__container"]}>
                <div className={styles["home__intro"]}>
                    <HomeHero />
                    <HomeAdvantages />
                    <HomeCategories />
                </div>
                <HomeAbout />
                <HomeReasons />
            </div>
        </div>
    );
}
