"use client";

import { useEffect, useId, useRef, useState } from "react";

import { CompareButton } from "@/features/compare";
import { selectProductQuantity, useCartStore } from "@/entities/cart";
import {
    PRODUCT_AVAILABILITY_LABELS,
    isPurchasable,
    type ProductAvailability,
} from "@/entities/product";
import { MAX_ITEM_QUANTITY } from "@/shared/config";
import { formatPrice } from "@/shared/lib/format";
import { Button, Icon } from "@/shared/ui";

import { validatePurchase } from "../api/validatePurchase";
import styles from "./ProductPage.module.css";

type ProductPurchaseProps = {
    productId: string;
    slug: string;
    name: string;
    /** Цена первого размера: она же в серверном HTML до выбора. */
    price: number;
    image: { src: string; alt: string };
    sizes: { value: string; label: string; price: number }[];
    /** Состояние наличия из серверных данных. */
    availability: ProductAvailability;
    /** Сколько единиц товара можно добавить в корзину. */
    maxQuantity: number;
};

function buttonLabel(availability: ProductAvailability): string {
    if (availability === "out_of_stock") {
        return "Нет в наличии";
    }
    return availability === "preorder" ? "Оформить предзаказ" : "В корзину";
}

/**
 * Блок покупки: размер, количество и добавление в корзину.
 * Один клиентский остров держит состояние для панели и мобильной полосы,
 * поэтому цена и наличие в них всегда совпадают.
 */
export function ProductPurchase({
    productId,
    slug,
    name,
    price,
    image,
    sizes,
    availability,
    maxQuantity,
}: ProductPurchaseProps) {
    const [size, setSize] = useState(sizes[0]?.value ?? "");
    const [quantityText, setQuantityText] = useState("1");
    const [status, setStatus] = useState("");
    const [currentAvailability, setCurrentAvailability] = useState(availability);
    const [quantityLimit, setQuantityLimit] = useState(maxQuantity);
    const [pending, setPending] = useState(false);
    const [stickyHidden, setStickyHidden] = useState(true);
    const sizeId = useId();
    const quantityId = useId();
    const statusId = useId();
    const quantityRef = useRef<HTMLInputElement>(null);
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
    const purchasable = isPurchasable(currentAvailability);
    const quantityMax = Math.max(1, Math.min(MAX_ITEM_QUANTITY, quantityLimit));
    const quantity = Number(quantityText);
    const validQuantity = /^\d+$/.test(quantityText) && quantity >= 1 && quantity <= quantityMax;
    const canBuy = Boolean(selectedSize) && purchasable;
    const label = pending ? "Проверяем…" : buttonLabel(currentAvailability);
    const feedback = pending
        ? "Проверяем наличие…"
        : canBuy && !validQuantity
          ? `Укажите целое количество от 1 до ${quantityMax}.`
          : status;

    async function addToCart() {
        if (!selectedSize || !canBuy || pending) {
            return;
        }

        if (!validQuantity) {
            quantityRef.current?.focus();
            return;
        }

        setPending(true);
        try {
            const inCart = selectProductQuantity(useCartStore.getState(), productId);
            const check = await validatePurchase({
                productId,
                size: selectedSize.value,
                quantity,
                ...(inCart > 0 ? { inCart } : {}),
            });

            if (!check) {
                setStatus("Не удалось проверить наличие. Попробуйте ещё раз.");
                return;
            }

            setCurrentAvailability(check.availability);
            setQuantityLimit(check.maxQuantity);

            if (!isPurchasable(check.availability) || check.maxQuantity === 0) {
                setStatus("Товара нет в наличии");
                return;
            }

            if (quantity > check.maxQuantity) {
                setQuantityText(String(check.maxQuantity));
            }
            const inStock = check.availability === "in_stock";
            // Для большого запаса прибавка привязана к количеству до запроса.
            if (
                inStock &&
                check.maxQuantity === MAX_ITEM_QUANTITY &&
                inCart !== selectProductQuantity(useCartStore.getState(), productId)
            ) {
                setStatus("Корзина изменилась. Повторите добавление.");
                return;
            }
            const stockLimit =
                check.maxAdditional === undefined
                    ? check.maxQuantity
                    : inCart + check.maxAdditional;
            const added = addItem(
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
                inStock ? stockLimit : undefined,
            );

            if (added < quantity) {
                const sizeAtLimit = useCartStore
                    .getState()
                    .items.some(
                        (item) =>
                            item.productId === productId &&
                            item.size === selectedSize.value &&
                            item.quantity >= MAX_ITEM_QUANTITY,
                    );
                const sizeLimit = `В корзине может быть не более ${MAX_ITEM_QUANTITY} шт. одного размера.`;
                if (added === 0) {
                    setStatus(sizeAtLimit ? sizeLimit : "Весь доступный остаток уже в корзине.");
                    return;
                }

                setQuantityText(String(added));
                const limit = sizeAtLimit
                    ? sizeLimit
                    : check.maxQuantity < MAX_ITEM_QUANTITY
                      ? `В наличии ${check.maxQuantity} шт.`
                      : "Доступно меньше, чем запрошено.";
                setStatus(`${limit} Добавили в корзину: ${selectedSize.label}, ${added} шт.`);
                return;
            }

            setStatus(`Товар добавлен в корзину: ${selectedSize.label}, ${added} шт.`);
        } catch {
            setStatus("Не удалось проверить наличие. Попробуйте ещё раз.");
        } finally {
            setPending(false);
        }
    }

    function changeQuantity(value: string) {
        const tooMany = /^\d+$/.test(value) && Number(value) > quantityMax;
        setQuantityText(tooMany ? String(quantityMax) : value);
        setStatus(tooMany ? `Количество ограничено: ${quantityMax} шт.` : "");
    }

    // Не снимаем фокус с нажатой кнопки, пока запрос в пути.
    const buyButtonProps = {
        onClick: addToCart,
        disabled: !canBuy,
        "aria-busy": pending || undefined,
        "aria-disabled": pending || undefined,
        "aria-describedby": statusId,
    };

    return (
        <div className={styles["purchase"]} ref={containerRef}>
            <div className={styles["purchase__summary"]}>
                <p className={styles["purchase__price"]}>{formatPrice(currentPrice)}</p>

                <p
                    className={styles["purchase__availability"]}
                    data-availability={currentAvailability}
                >
                    {PRODUCT_AVAILABILITY_LABELS[currentAvailability]}
                </p>

                {currentAvailability === "preorder" && (
                    <p className={styles["purchase__availability-note"]}>
                        Привезём под заказ. Менеджер уточнит сроки после оформления.
                    </p>
                )}

                {currentAvailability === "out_of_stock" && (
                    <p className={styles["purchase__availability-note"]}>
                        Товар закончился. Оставьте заявку на консультацию, и мы сообщим о
                        поступлении.
                    </p>
                )}
            </div>

            <div className={styles["purchase__actions"]}>
                <Button size="large" {...buyButtonProps}>
                    {label}
                </Button>
                <a className={styles["purchase__consultation"]} href="#consultation">
                    Консультация
                </a>
            </div>

            <CompareButton productId={productId} />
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
                            onClick={() => changeQuantity(String(quantity - 1))}
                            disabled={!purchasable || pending || !validQuantity || quantity <= 1}
                        >
                            −
                        </button>
                        <input
                            ref={quantityRef}
                            id={quantityId}
                            inputMode="numeric"
                            aria-invalid={!validQuantity || undefined}
                            aria-describedby={!validQuantity ? statusId : undefined}
                            className={styles["purchase__quantity"]}
                            type="number"
                            min={1}
                            max={quantityMax}
                            value={quantityText}
                            onChange={(event) => changeQuantity(event.currentTarget.value)}
                            disabled={!purchasable || pending}
                        />
                        <button
                            type="button"
                            className={styles["purchase__step"]}
                            aria-label="Увеличить количество"
                            onClick={() => changeQuantity(String(validQuantity ? quantity + 1 : 1))}
                            disabled={
                                !purchasable ||
                                pending ||
                                (validQuantity && quantity >= quantityMax)
                            }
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
                            onChange={(event) => {
                                setSize(event.currentTarget.value);
                                setStatus("");
                            }}
                            disabled={pending || sizes.length === 0}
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

            <p
                id={statusId}
                className={styles["purchase__status"]}
                role="status"
                aria-live="polite"
            >
                {feedback}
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
                <span className={styles["purchase__sticky-info"]}>
                    <span
                        className={styles["purchase__sticky-availability"]}
                        data-availability={currentAvailability}
                    >
                        {PRODUCT_AVAILABILITY_LABELS[currentAvailability]}
                    </span>
                    <span className={styles["purchase__sticky-price"]}>
                        {formatPrice(currentPrice)}
                    </span>
                </span>
                <Button {...buyButtonProps} aria-label={`${label}, быстрая покупка`}>
                    {label}
                </Button>
            </div>
        </div>
    );
}
