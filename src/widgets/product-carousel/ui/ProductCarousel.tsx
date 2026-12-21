"use client";

import { useEffect, useId, useRef, useState } from "react";

import { ProductCard, type ProductCardProduct } from "@/entities/product";
import { useFavoritesStore, useFavoritesHydration } from "@/features/toggle-favorite";
import { CompareButton } from "@/features/compare";
import { useAddProductCard } from "@/features/add-product-card";
import { Button, Icon, Notice } from "@/shared/ui";

import styles from "./ProductCarousel.module.css";

type ProductCarouselProps = {
    title: string;
    products: ProductCardProduct[];
    variant?: "default" | "home";
    className?: string;
    onAddToCart?: (productId: string, size: string) => void;
};

/** Клиентская лента серверно переданных карточек товаров. */
export function ProductCarousel({
    title,
    products,
    variant = "default",
    className,
    onAddToCart,
}: ProductCarouselProps) {
    const favoriteIds = useFavoritesStore((s) => s.productIds);
    const toggle = useFavoritesStore((s) => s.toggleFavorite);
    const add = useAddProductCard();
    const [feedback, setFeedback] = useState("");
    useFavoritesHydration();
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
        if (direction === -1 ? !canScrollBack : !canScrollForward) {
            return;
        }

        const list = listRef.current;
        if (list) {
            list.scrollBy({ left: direction * list.clientWidth });
        }
    }

    return (
        <section
            className={[
                styles["product-carousel"],
                variant === "home" && styles["product-carousel--home"],
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            aria-labelledby={listId}
        >
            <div className={styles["product-carousel__header"]}>
                <h2 className={styles["product-carousel__title"]} id={listId}>
                    {title}
                </h2>
                <div className={styles["product-carousel__controls"]}>
                    <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        className={styles["product-carousel__control"]}
                        aria-label={`Прокрутить «${title}» назад`}
                        aria-controls={`${listId}-list`}
                        aria-disabled={!canScrollBack || undefined}
                        tabIndex={canScrollBack ? undefined : -1}
                        onClick={() => scroll(-1)}
                    >
                        <Icon name="arrow-chevron-left" size={24} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        className={styles["product-carousel__control"]}
                        aria-label={`Прокрутить «${title}» вперёд`}
                        aria-controls={`${listId}-list`}
                        aria-disabled={!canScrollForward || undefined}
                        tabIndex={canScrollForward ? undefined : -1}
                        onClick={() => scroll(1)}
                    >
                        <Icon name="arrow-chevron-right-2" size={24} />
                    </Button>
                </div>
            </div>
            <ul
                className={styles["product-carousel__list"]}
                id={`${listId}-list`}
                ref={listRef}
                role="list"
                aria-label={title}
            >
                {products.map((product, index) => (
                    <li className={styles["product-carousel__item"]} key={product.id}>
                        <ProductCard
                            product={product}
                            comparison={<CompareButton productId={product.id} compact />}
                            headingLevel={3}
                            priority={variant !== "home" && index === 0}
                            isFavorite={favoriteIds.includes(product.id)}
                            onFavoriteToggle={toggle}
                            onAddToCart={
                                onAddToCart ??
                                ((_, size) => {
                                    const count = add(product, size);
                                    setFeedback(
                                        count
                                            ? "В корзине: " + product.name + ", " + size
                                            : "Проверьте размер или количество в корзине.",
                                    );
                                })
                            }
                        />
                    </li>
                ))}
            </ul>
            {feedback && <Notice>{feedback}</Notice>}
        </section>
    );
}
