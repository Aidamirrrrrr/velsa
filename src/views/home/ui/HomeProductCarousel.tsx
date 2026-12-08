"use client";

import { useEffect, useId, useRef, useState } from "react";

import { ProductCard, type ProductCardProduct } from "@/entities/product";
import { Button, Icon } from "@/shared/ui";

import styles from "./home.module.css";

type HomeProductCarouselProps = {
    title: string;
    products: ProductCardProduct[];
};

/** Горизонтальная лента серверно переданных карточек товаров. */
export function HomeProductCarousel({ title, products }: HomeProductCarouselProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const listId = useId();
    const [canScrollBack, setCanScrollBack] = useState(false);
    const [canScrollForward, setCanScrollForward] = useState(products.length > 1);

    useEffect(() => {
        const currentList = listRef.current;
        if (!currentList) {
            return;
        }
        const list = currentList;

        function updateScrollState() {
            if (!list.clientWidth) {
                return;
            }
            setCanScrollBack(list.scrollLeft > 1);
            setCanScrollForward(list.scrollLeft + list.clientWidth < list.scrollWidth - 1);
        }

        list.addEventListener("scroll", updateScrollState, { passive: true });
        window.addEventListener("resize", updateScrollState);
        const resizeObserver =
            typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateScrollState);
        resizeObserver?.observe(list);
        updateScrollState();

        return () => {
            list.removeEventListener("scroll", updateScrollState);
            window.removeEventListener("resize", updateScrollState);
            resizeObserver?.disconnect();
        };
    }, [products.length]);

    if (products.length === 0) {
        return null;
    }

    function scroll(direction: -1 | 1) {
        const list = listRef.current;
        if (list) {
            list.scrollBy({ left: direction * list.clientWidth });
        }
    }

    return (
        <section className={styles["home__product-carousel"]} aria-labelledby={listId}>
            <div className={styles["home__product-carousel-header"]}>
                <h2 className={styles["home__section-title"]} id={listId}>
                    {title}
                </h2>
                <div className={styles["home__product-carousel-controls"]}>
                    <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        className={styles["home__product-carousel-control"]}
                        aria-label={`Прокрутить «${title}» назад`}
                        aria-controls={`${listId}-list`}
                        disabled={!canScrollBack}
                        onClick={() => scroll(-1)}
                    >
                        <Icon name="arrow-chevron-left" size={24} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        className={styles["home__product-carousel-control"]}
                        aria-label={`Прокрутить «${title}» вперёд`}
                        aria-controls={`${listId}-list`}
                        disabled={!canScrollForward}
                        onClick={() => scroll(1)}
                    >
                        <Icon name="arrow-chevron-right-2" size={24} />
                    </Button>
                </div>
            </div>
            <ul
                className={styles["home__product-carousel-list"]}
                id={`${listId}-list`}
                ref={listRef}
                role="list"
                aria-label={title}
            >
                {products.map((product) => (
                    <li className={styles["home__product-carousel-item"]} key={product.id}>
                        <ProductCard product={product} headingLevel={3} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
