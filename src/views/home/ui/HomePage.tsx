import { HomeAbout } from "./HomeAbout";
import { HomeAdvantages } from "./HomeAdvantages";
import { HomeCategories } from "./HomeCategories";
import { HomeHero } from "./HomeHero";
import { HomeReasons } from "./HomeReasons";
import { HomeProductCarousel } from "./HomeProductCarousel";
import type { HomeProductCarousels } from "../api/homeProducts";
import styles from "./home.module.css";

/**
 * Главная страница по макету `Главная` (`1761:95460`).
 * Форма подбора матраса (#85) добавляется отдельной задачей.
 */
export function HomePage({ productCarousels }: { productCarousels: HomeProductCarousels }) {
    return (
        <div className={styles.home}>
            <div className={styles["home__container"]}>
                <div className={styles["home__intro"]}>
                    <HomeHero />
                    <HomeAdvantages />
                    <HomeCategories />
                </div>
                <HomeProductCarousel title="Хиты продаж" products={productCarousels.hits} />
                {/* Форма подбора матраса появится здесь в задаче #85. */}
                <HomeProductCarousel title="Новинки" products={productCarousels.newItems} />
                <HomeAbout />
                <HomeReasons />
            </div>
        </div>
    );
}
