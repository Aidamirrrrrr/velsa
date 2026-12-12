"use client";

import Image from "next/image";
import NextLink from "next/link";
import { useId, useState } from "react";

import type { CartItem } from "@/entities/cart";
import { useFavoritesStore, useFavoritesHydration } from "@/features/toggle-favorite";
import { MAX_ITEM_QUANTITY } from "@/shared/config";
import { formatPrice } from "@/shared/lib/format";
import { Button, Icon } from "@/shared/ui";

import styles from "./CartPage.module.css";

const FALLBACK_IMAGE = "/images/catalog/mattress.jpg";

type CartItemRowProps = {
    item: CartItem;
    selected: boolean;
    priority?: boolean;
    onSelectChange: () => void;
    onQuantityChange: (quantity: number) => void;
    onRemove: () => void;
};

function itemTitle(item: CartItem): string {
    return item.size ? `${item.name}, размер ${item.size}` : item.name;
}

/** Счётчик количества в строке корзины. */
function CartQuantity({
    value,
    label,
    onChange,
}: {
    value: number;
    label: string;
    onChange: (quantity: number) => void;
}) {
    const id = useId();
    const [text, setText] = useState(String(value));
    const [lastValue, setLastValue] = useState(value);

    if (lastValue !== value) {
        setLastValue(value);
        setText(String(value));
    }

    function apply(next: number) {
        const clamped = Math.min(MAX_ITEM_QUANTITY, Math.max(1, next));
        onChange(clamped);
        setText(String(clamped));
    }

    function handleInput(next: string) {
        setText(next);
        const parsed = Number(next);
        if (next !== "" && Number.isFinite(parsed) && parsed >= 1) {
            onChange(Math.min(MAX_ITEM_QUANTITY, Math.trunc(parsed)));
        }
    }

    return (
        <div className={styles["cart__stepper"]}>
            <button
                type="button"
                className={styles["cart__step"]}
                aria-label={`Уменьшить количество: ${label}`}
                onClick={() => apply(value - 1)}
                disabled={value <= 1}
            >
                −
            </button>
            <label className="u-visually-hidden" htmlFor={id}>
                Количество: {label}
            </label>
            <input
                id={id}
                className={styles["cart__quantity"]}
                type="number"
                min={1}
                max={MAX_ITEM_QUANTITY}
                value={text}
                onChange={(event) => handleInput(event.currentTarget.value)}
                onBlur={() => setText(String(value))}
            />
            <button
                type="button"
                className={styles["cart__step"]}
                aria-label={`Увеличить количество: ${label}`}
                onClick={() => apply(value + 1)}
                disabled={value >= MAX_ITEM_QUANTITY}
            >
                +
            </button>
        </div>
    );
}

/** Строка товара в корзине: выбор, изображение, размер, количество и цена. */
export function CartItemRow({
    item,
    selected,
    priority = false,
    onSelectChange,
    onQuantityChange,
    onRemove,
}: CartItemRowProps) {
    useFavoritesHydration();
    const favorite = useFavoritesStore((s) => s.productIds.includes(item.productId));
    const toggle = useFavoritesStore((s) => s.toggleFavorite);
    const title = itemTitle(item);
    const imageSrc = item.imageUrl ?? FALLBACK_IMAGE;
    const imageAlt = item.imageAlt ?? item.name;

    return (
        <li className={styles["cart__item"]}>
            <input
                className={styles["cart__item-checkbox"]}
                type="checkbox"
                checked={selected}
                aria-label={`Выбрать ${title}`}
                onChange={onSelectChange}
            />

            <div className={styles["cart__item-media"]}>
                <Image
                    src={imageSrc}
                    alt={imageAlt}
                    fill
                    priority={priority}
                    sizes="(max-width: 767px) 96px, 220px"
                    className={styles["cart__item-image"]}
                />
            </div>

            <div className={styles["cart__item-info"]}>
                <h2 className={styles["cart__item-title"]}>
                    <NextLink href={`/product/${item.slug}`} className={styles["cart__item-link"]}>
                        {item.name}
                    </NextLink>
                </h2>
                {item.size && <p className={styles["cart__item-size"]}>Размер: {item.size}</p>}
            </div>

            <div className={styles["cart__item-actions"]}>
                <div className={styles["cart__item-tools"]}>
                    <Button
                        variant="tertiary"
                        size="small"
                        iconOnly
                        className={styles["cart__item-delete"]}
                        aria-label={`Удалить ${title}`}
                        onClick={onRemove}
                    >
                        <Icon name="action-delete-2" size={24} />
                    </Button>

                    <Button
                        variant="tertiary"
                        size="small"
                        iconOnly
                        aria-pressed={favorite}
                        aria-label={
                            (favorite ? "Убрать из избранного: " : "Добавить в избранное: ") + title
                        }
                        onClick={() => toggle(item.productId)}
                    >
                        <Icon
                            name={favorite ? "action-heart-filled" : "action-heart-outline"}
                            size={24}
                        />
                    </Button>
                </div>
                <CartQuantity value={item.quantity} label={title} onChange={onQuantityChange} />

                <p className={styles["cart__item-price"]}>
                    {formatPrice(item.price * item.quantity)}
                </p>
            </div>
        </li>
    );
}
