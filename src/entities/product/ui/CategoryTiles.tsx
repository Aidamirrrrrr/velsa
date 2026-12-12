import Image from "next/image";
import NextLink from "next/link";
import {Icon} from "@/shared/ui";
import {categories} from "../config/categories";
import styles from "./CategoryTiles.module.css";

export function CategoryTiles(){
    return (<ul className={styles["tiles__categories-list"]}>
                {categories.map((category) => (
                    <li key={category.href} className={styles["tiles__category-item"]}>
                        <NextLink href={category.href} className={styles["tiles__category"]}>
                            <Image
                                className={styles["tiles__category-image"]}
                                src={category.image.src}
                                alt={category.image.alt}
                                width={category.image.width}
                                height={category.image.height}
                                sizes="(max-width: 1023px) 100vw, 33vw"
                            />
                            <div className={styles["tiles__category-footer"]}>
                                <h3 className={styles["tiles__category-title"]}>{category.title}</h3>
                                <span className={styles["tiles__category-arrow"]} aria-hidden="true">
                                    <Icon name="arrow-chevron-right-2" size={24} />
                                </span>
                            </div>
                        </NextLink>
                    </li>
                ))}
            </ul>);
}
