"use client";

import Image from "next/image";
import { useState } from "react";

import { Button, Icon, Link } from "@/shared/ui";

import styles from "./ProductCard.module.css";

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
    characteristics: ProductCardCharacteristic[];
    sizes: { value: string; label: string; price: string }[];
};

export type ProductCardProps = {
    product: ProductCardProduct;
    size?: ProductCardSize;
    selectedSize?: string;
    defaultSize?: string;
    isFavorite?: boolean;
    onSizeChange?: (size: string) => void;
    onFavoriteToggle?: (productId: string) => void;
    onAddToCart?: (productId: string, size: string) => void;
};

export function ProductCard({
    product,
    size = "normal",
    selectedSize,
    defaultSize,
    isFavorite = false,
    onSizeChange,
    onFavoriteToggle,
    onAddToCart,
}: ProductCardProps) {
    const [internalSize, setInternalSize] = useState(defaultSize ?? product.sizes[0]?.value ?? "");
    const selectedVariant =
        product.sizes.find((option) => option.value === (selectedSize ?? internalSize)) ??
        product.sizes[0];
    const isCompact = size === "small";

    function handleSizeChange(value: string) {
        if (selectedSize === undefined) {
            setInternalSize(value);
        }
        onSizeChange?.(value);
    }

    return (
        <article className={styles.card} data-size={size}>
            <div className={styles.media}>
                <Link
                    href={product.href}
                    className={styles.imageLink}
                    aria-label={`Открыть товар ${product.name}`}
                >
                    <Image
                        src={product.image.src}
                        alt={product.image.alt}
                        fill
                        sizes={isCompact ? "164px" : "(max-width: 420px) 100vw, 420px"}
                        className={styles.image}
                    />
                </Link>
                {product.badges && product.badges.length > 0 && (
                    <ul className={styles.badges} aria-label="Метки товара">
                        {product.badges.map((badge) => (
                            <li
                                className={styles.badge}
                                data-type={badge.type}
                                key={`${badge.type}-${badge.label}`}
                            >
                                {badge.label}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className={styles.content}>
                <div className={styles.details}>
                    <div className={styles.titleGroup}>
                        <Link href={product.href} className={styles.titleLink}>
                            {isCompact ? (product.compactName ?? product.name) : product.name}
                        </Link>
                        {product.description && (
                            <p className={styles.description}>{product.description}</p>
                        )}
                    </div>

                    {product.characteristics.length > 0 && (
                        <ul className={styles.characteristics} aria-label="Характеристики товара">
                            {product.characteristics.map((characteristic) => (
                                <li className={styles.characteristic} key={characteristic.label}>
                                    <Icon name={characteristic.icon} size={16} />
                                    <span>{characteristic.value}</span>
                                    <span className={styles.visuallyHidden}>
                                        {characteristic.label}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className={styles.sizeRow}>
                        <span className={styles.sizeLabel}>Размер:</span>
                        <span className={styles.sizeValue}>{selectedVariant?.label ?? ""}</span>
                        <label className={styles.selectControl}>
                            <span className={styles.visuallyHidden}>Размер</span>
                            <select
                                aria-label="Размер"
                                className={styles.select}
                                value={selectedVariant?.value ?? ""}
                                onChange={(event) => handleSizeChange(event.currentTarget.value)}
                                disabled={product.sizes.length === 0}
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

                <div className={styles.purchase}>
                    <p className={styles.price}>{selectedVariant?.price ?? ""}</p>
                    <div className={styles.actions}>
                        <Button
                            variant="secondary"
                            size="small"
                            iconOnly
                            aria-label={
                                isFavorite ? "Убрать из избранного" : "Добавить в избранное"
                            }
                            aria-pressed={isFavorite}
                            className={styles.actionButton}
                            onClick={() => onFavoriteToggle?.(product.id)}
                        >
                            <Icon
                                name={isFavorite ? "action-heart-filled" : "action-heart-outline"}
                                size={16}
                            />
                        </Button>
                        {isCompact ? (
                            <Button
                                variant="secondary"
                                size="small"
                                iconOnly
                                aria-label="В корзину"
                                className={styles.actionButton}
                                onClick={() =>
                                    selectedVariant &&
                                    onAddToCart?.(product.id, selectedVariant.value)
                                }
                                disabled={!selectedVariant}
                            >
                                <Icon name="other-shopping-cart" size={16} />
                            </Button>
                        ) : (
                            <Button
                                variant="secondary"
                                size="small"
                                iconRight={<Icon name="other-shopping-cart" size={16} />}
                                className={styles.cartButton}
                                onClick={() =>
                                    selectedVariant &&
                                    onAddToCart?.(product.id, selectedVariant.value)
                                }
                                disabled={!selectedVariant}
                            >
                                В корзину
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}
