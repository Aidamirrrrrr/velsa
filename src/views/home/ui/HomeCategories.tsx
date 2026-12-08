import Image from "next/image";
import NextLink from "next/link";

import { Icon } from "@/shared/ui";

import { categories } from "../config/content";
import styles from "./home.module.css";

/** Три категории каталога: вся карточка — ссылка на категорию. */
export function HomeCategories() {
    return (
        <section className={styles["home__categories"]} aria-labelledby="home-categories-title">
            <h2 id="home-categories-title" className="u-visually-hidden">
                Категории товаров
            </h2>
            <ul className={styles["home__categories-list"]}>
                {categories.map((category) => (
                    <li key={category.href} className={styles["home__category-item"]}>
                        <NextLink href={category.href} className={styles["home__category"]}>
                            <Image
                                className={styles["home__category-image"]}
                                src={category.image.src}
                                alt={category.image.alt}
                                width={category.image.width}
                                height={category.image.height}
                                sizes="(max-width: 1023px) 100vw, 33vw"
                            />
                            <div className={styles["home__category-footer"]}>
                                <h3 className={styles["home__category-title"]}>{category.title}</h3>
                                <span className={styles["home__category-arrow"]} aria-hidden="true">
                                    <Icon name="arrow-chevron-right-2" size={24} />
                                </span>
                            </div>
                        </NextLink>
                    </li>
                ))}
            </ul>
        </section>
    );
}
