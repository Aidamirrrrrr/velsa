import { HomeAbout } from "./HomeAbout";
import { HomeAdvantages } from "./HomeAdvantages";
import { HomeCategories } from "./HomeCategories";
import { HomeHero } from "./HomeHero";
import { HomeMattressPicker } from "./HomeMattressPicker";
import { HomeReasons } from "./HomeReasons";
import { ProductCarousel } from "@/widgets/product-carousel";
import type { HomeProductCarousels } from "../api/homeProducts";
import styles from "./home.module.css";

/**
 * Главная страница по макету `Главная` (`1761:95460`).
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
                <ProductCarousel
                    title="Хиты продаж"
                    products={productCarousels.hits}
                    variant="home"
                />
                <HomeMattressPicker />
                <ProductCarousel
                    title="Новинки"
                    products={productCarousels.newItems}
                    variant="home"
                />
                <HomeAbout />
                <HomeReasons />
            </div>
        </div>
    );
}
