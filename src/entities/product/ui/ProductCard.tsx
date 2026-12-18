"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import { Button, Icon, Link } from "@/shared/ui";

import { PRODUCT_AVAILABILITY_LABELS, type ProductAvailability } from "../model/availability";
import styles from "./ProductCard.module.css";

const rubles = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
});

export type ProductCardSize = "normal" | "small";

export type ProductCardBadge = {
    label: string;
    type: "hit" | "new";
};

export type ProductCardCharacteristic = {
    icon: "other-rigidity-2" | "arrow-up-down-3" | "other-kg-2";
    label: string;
    value: string;
};

export type ProductCardProduct = {
    id: string;
    href: string;
    name: string;
    compactName?: string;
    description?: string;
    image: { src: string; alt: string };
    badges?: ProductCardBadge[];
    availability: ProductAvailability;
    characteristics: ProductCardCharacteristic[];
    sizes: { value: string; label: string; price: number }[];
};

export type ProductCardProps = {
    product: ProductCardProduct;
    size?: ProductCardSize;
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    priority?: boolean;
    selectedSize?: string;
    defaultSize?: string;
    isFavorite?: boolean;
    showActions?: boolean;
    comparison?: ReactNode;
    /** Оставляет ссылку доступной, пока выбор размера и действия не готовы. */
    controlsDisabled?: boolean;
    onSizeChange?: (size: string) => void;
    onFavoriteToggle?: (productId: string) => void;
    onAddToCart?: (productId: string, size: string) => void;
};

export function ProductCard({
    product,
    size = "normal",
    headingLevel = 3,
    priority = false,
    selectedSize,
    defaultSize,
    isFavorite = true,
    showActions = true,
    comparison,
    controlsDisabled = false,
    onSizeChange,
    onFavoriteToggle,
    onAddToCart,
}: ProductCardProps) {
    const [internalSize, setInternalSize] = useState(defaultSize ?? product.sizes[0]?.value ?? "");
    const selectedVariant =
        product.sizes.find((option) => option.value === (selectedSize ?? internalSize)) ??
        product.sizes[0];
    const isCompact = size === "small";
    const available = product.availability !== "out_of_stock";
    const availabilityLabel = PRODUCT_AVAILABILITY_LABELS[product.availability];
    const Heading = `h${headingLevel}` as "h2" | "h3" | "h4" | "h5" | "h6";
    const cardClassName = [styles["product-card"], isCompact && styles["product-card--small"]]
        .filter(Boolean)
        .join(" ");

    function handleSizeChange(value: string) {
        if (selectedSize === undefined) {
            setInternalSize(value);
        }
        onSizeChange?.(value);
    }

    return (
        <article className={cardClassName} data-size={size}>
            <div className={styles["product-card__media"]}>
                <Image
                    src={product.image.src}
                    alt={product.image.alt}
                    fill
                    sizes={isCompact ? "144px" : "(max-width: 420px) 100vw, 372px"}
                    loading={priority ? "eager" : "lazy"}
                    fetchPriority={priority ? "high" : "auto"}
                    className={styles["product-card__image"]}
                />
                {product.badges && product.badges.length > 0 && (
                    <ul className={styles["product-card__badges"]} aria-label="Метки товара">
                        {product.badges.map((badge) => (
                            <li
                                className={styles["product-card__badge"]}
                                data-type={badge.type}
                                key={`${badge.type}-${badge.label}`}
                            >
                                {badge.label}
                            </li>
                        ))}
                    </ul>
                )}
                {showActions && comparison}
            </div>

            <div className={styles["product-card__content"]}>
                <div className={styles["product-card__details"]}>
                    <div className={styles["product-card__title-group"]}>
                        <Heading className={styles["product-card__title"]}>
                            <Link
                                href={product.href}
                                className={styles["product-card__title-link"]}
                            >
                                {isCompact ? (product.compactName ?? product.name) : product.name}
                            </Link>
                        </Heading>
                        {product.description && (
                            <p className={styles["product-card__description"]}>
                                {product.description}
                            </p>
                        )}
                    </div>

                    {product.characteristics.length > 0 && (
                        <ul
                            className={styles["product-card__characteristics"]}
                            aria-label="Характеристики товара"
                        >
                            {product.characteristics.map((characteristic) => (
                                <li
                                    className={styles["product-card__characteristic"]}
                                    key={characteristic.label}
                                >
                                    <span className="u-visually-hidden">
                                        {characteristic.label}:
                                    </span>
                                    <Icon
                                        name={characteristic.icon}
                                        size={isCompact ? 12 : 16}
                                        className={styles["product-card__characteristic-icon"]}
                                    />
                                    <span>{characteristic.value}</span>
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className={styles["product-card__size-row"]}>
                        <span className={styles["product-card__size-label"]}>Размер:</span>
                        <span className={styles["product-card__size-value"]}>
                            {selectedVariant?.label ?? ""}
                        </span>
                        <label className={styles["product-card__select-control"]}>
                            <span className="u-visually-hidden">Размер</span>
                            <select
                                aria-label="Размер"
                                className={styles["product-card__select"]}
                                value={selectedVariant?.value ?? ""}
                                onChange={(event) => handleSizeChange(event.currentTarget.value)}
                                disabled={controlsDisabled || product.sizes.length === 0}
                            >
                                {product.sizes.map((option) => (
                                    <option value={option.value} key={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <Icon name="arrow-chevron-down" size={16} />
                        </label>
                    </div>
                </div>

                <div className={styles["product-card__purchase"]}>
                    <p className={styles["product-card__price"]}>
                        {selectedVariant ? rubles.format(selectedVariant.price) : ""}
                    </p>
                    {product.availability !== "in_stock" && (
                        <p
                            className={styles["product-card__availability"]}
                            data-availability={product.availability}
                        >
                            {availabilityLabel}
                        </p>
                    )}
                    {showActions && (
                        <div className={styles["product-card__actions"]}>
                            <Button
                                variant="secondary"
                                size="small"
                                iconOnly
                                aria-label={
                                    isFavorite ? "Убрать из избранного" : "Добавить в избранное"
                                }
                                aria-pressed={isFavorite}
                                disabled={controlsDisabled}
                                className={styles["product-card__action-button"]}
                                onClick={() => onFavoriteToggle?.(product.id)}
                            >
                                <Icon
                                    name={
                                        isFavorite ? "action-heart-filled" : "action-heart-outline"
                                    }
                                    size={16}
                                />
                            </Button>
                            {isCompact ? (
                                <Button
                                    variant="secondary"
                                    size="small"
                                    iconOnly
                                    aria-label={available ? "В корзину" : "Нет в наличии"}
                                    className={styles["product-card__action-button"]}
                                    onClick={() =>
                                        selectedVariant &&
                                        onAddToCart?.(product.id, selectedVariant.value)
                                    }
                                    disabled={controlsDisabled || !selectedVariant || !available}
                                >
                                    <Icon name="other-shopping-cart-2" size={16} />
                                </Button>
                            ) : (
                                <Button
                                    variant="secondary"
                                    size="small"
                                    iconRight={<Icon name="other-shopping-cart-2" size={16} />}
                                    className={styles["product-card__cart-button"]}
                                    onClick={() =>
                                        selectedVariant &&
                                        onAddToCart?.(product.id, selectedVariant.value)
                                    }
                                    disabled={controlsDisabled || !selectedVariant || !available}
                                >
                                    {available ? "В корзину" : "Нет в наличии"}
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
}
