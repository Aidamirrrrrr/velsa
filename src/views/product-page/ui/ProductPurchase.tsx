"use client";

import { useEffect, useId, useRef, useState } from "react";

import { useCartStore } from "@/entities/cart";
import { formatPrice } from "@/shared/lib/format";
import { Button, Icon } from "@/shared/ui";

import styles from "./ProductPage.module.css";

type ProductPurchaseProps = {
    productId: string;
    slug: string;
    name: string;
    /** Цена первого размера: она же в серверном HTML до выбора. */
    price: number;
    image: { src: string; alt: string };
    sizes: { value: string; label: string; price: number }[];
};

/**
 * Блок покупки: размер, количество и добавление в корзину.
 * Один клиентский остров держит состояние для панели и мобильной полосы,
 * поэтому цена в них всегда совпадает.
 */
export function ProductPurchase({
    productId,
    slug,
    name,
    price,
    image,
    sizes,
}: ProductPurchaseProps) {
    const [size, setSize] = useState(sizes[0]?.value ?? "");
    const [quantity, setQuantity] = useState(1);
    const [quantityText, setQuantityText] = useState("1");
    const [status, setStatus] = useState("");
    const [stickyHidden, setStickyHidden] = useState(true);
    const sizeId = useId();
    const quantityId = useId();
    const addItem = useCartStore((state) => state.addItem);
    const containerRef = useRef<HTMLDivElement>(null);

    // Липкая панель появляется после блока покупки и уступает место футеру.
    useEffect(() => {
        function updateStickyVisibility() {
            const container = containerRef.current;
            const footer = document.querySelector("footer");
            const purchaseVisible = container ? container.getBoundingClientRect().bottom > 0 : true;
            const footerVisible = footer
                ? footer.getBoundingClientRect().top < window.innerHeight
                : false;
            setStickyHidden(purchaseVisible || footerVisible);
        }

        updateStickyVisibility();
        window.addEventListener("scroll", updateStickyVisibility, { passive: true });
        window.addEventListener("resize", updateStickyVisibility);
        return () => {
            window.removeEventListener("scroll", updateStickyVisibility);
            window.removeEventListener("resize", updateStickyVisibility);
        };
    }, []);

    const selectedSize = sizes.find((option) => option.value === size) ?? sizes[0];
    const currentPrice = selectedSize?.price ?? price;
    const canBuy = Boolean(selectedSize);

    function addToCart() {
        if (!selectedSize) {
            return;
        }
        addItem(
            {
                productId,
                slug,
                name,
                price: currentPrice,
                size: selectedSize.value,
                imageUrl: image.src,
                imageAlt: image.alt,
            },
            quantity,
        );
        setStatus(`Товар добавлен в корзину: ${selectedSize.label}, ${quantity} шт.`);
    }

    function changeQuantity(next: number) {
        const clamped = Math.min(99, Math.max(1, next));
        setQuantity(clamped);
        setQuantityText(String(clamped));
    }

    function handleQuantityInput(value: string) {
        setQuantityText(value);
        const parsed = Number(value);
        if (value !== "" && Number.isFinite(parsed) && parsed >= 1) {
            setQuantity(Math.min(99, Math.trunc(parsed)));
        }
    }

    return (
        <div className={styles["purchase"]} ref={containerRef}>
            <p className={styles["purchase__price"]}>{formatPrice(currentPrice)}</p>

            <div className={styles["purchase__actions"]}>
                <Button size="large" onClick={addToCart} disabled={!canBuy}>
                    В корзину
                </Button>
                <a className={styles["purchase__consultation"]} href="#consultation">
                    Консультация
                </a>
            </div>

            <div className={styles["purchase__controls"]}>
                <div className={styles["purchase__row"]}>
                    <label className={styles["purchase__label"]} htmlFor={quantityId}>
                        Количество
                    </label>
                    <div className={styles["purchase__stepper"]}>
                        <button
                            type="button"
                            className={styles["purchase__step"]}
                            aria-label="Уменьшить количество"
                            onClick={() => changeQuantity(quantity - 1)}
                            disabled={quantity <= 1}
                        >
                            −
                        </button>
                        <input
                            id={quantityId}
                            className={styles["purchase__quantity"]}
                            type="number"
                            min={1}
                            max={99}
                            value={quantityText}
                            onChange={(event) => handleQuantityInput(event.currentTarget.value)}
                            onBlur={() => setQuantityText(String(quantity))}
                        />
                        <button
                            type="button"
                            className={styles["purchase__step"]}
                            aria-label="Увеличить количество"
                            onClick={() => changeQuantity(quantity + 1)}
                            disabled={quantity >= 99}
                        >
                            +
                        </button>
                    </div>
                </div>

                <div className={styles["purchase__row"]}>
                    <label className={styles["purchase__label"]} htmlFor={sizeId}>
                        Размеры
                    </label>
                    <div className={styles["purchase__select-wrap"]}>
                        <select
                            id={sizeId}
                            className={styles["purchase__select"]}
                            value={size}
                            onChange={(event) => setSize(event.currentTarget.value)}
                            disabled={sizes.length === 0}
                        >
                            {sizes.length === 0 && <option value="">Нет размеров</option>}
                            {sizes.map((option) => (
                                <option value={option.value} key={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <Icon name="arrow-chevron-down" size={16} />
                    </div>
                </div>
            </div>

            <p className={styles["purchase__status"]} role="status" aria-live="polite">
                {status}
            </p>

            <div
                className={[
                    styles["purchase__sticky"],
                    stickyHidden && styles["purchase__sticky--hidden"],
                ]
                    .filter(Boolean)
                    .join(" ")}
                role="region"
                aria-label="Быстрая покупка"
            >
                <span className={styles["purchase__sticky-price"]}>
                    {formatPrice(currentPrice)}
                </span>
                <Button
                    onClick={addToCart}
                    disabled={!canBuy}
                    aria-label="В корзину, быстрая покупка"
                >
                    В корзину
                </Button>
            </div>
        </div>
    );
}
