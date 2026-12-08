import Image from "next/image";
import NextLink from "next/link";

import { Icon } from "@/shared/ui";

import { heroContent } from "../config/content";
import styles from "./home.module.css";

/** Первый экран главной: фото, заголовок страницы и переход в каталог матрасов. */
export function HomeHero() {
    const { titleLines, subtitle, cta, image } = heroContent;

    return (
        <section className={styles["home__hero"]} aria-labelledby="home-title">
            <Image
                className={styles["home__hero-image"]}
                src={image.src}
                alt={image.alt}
                width={image.width}
                height={image.height}
                sizes="(max-width: 1919px) 100vw, 1770px"
                loading="eager"
                fetchPriority="high"
            />
            <div className={styles["home__hero-content"]}>
                <div className={styles["home__hero-text"]}>
                    <h1 id="home-title" className={styles["home__hero-title"]}>
                        {titleLines[0]} <br />
                        {titleLines[1]}
                    </h1>
                    <p className={styles["home__hero-subtitle"]}>{subtitle}</p>
                </div>
                <NextLink href={cta.href} className={styles["home__hero-cta"]}>
                    {cta.label}
                    <span className={styles["home__hero-cta-icon"]} aria-hidden="true">
                        <Icon name="arrow-up-right-25-4166" size={24} />
                    </span>
                </NextLink>
            </div>
        </section>
    );
}
