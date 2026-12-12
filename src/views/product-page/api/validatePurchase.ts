"use server";

import "server-only";

import {
    getMaxPurchasableQuantity,
    getProductAvailability,
    type ProductAvailability,
} from "@/entities/product";
import { prisma } from "@/shared/api/prisma";
import { MAX_ITEM_QUANTITY } from "@/shared/config";

/** Результат серверной проверки наличия товара. */
export type PurchaseCheck = {
    availability: ProductAvailability;
    /** Предел одного размера, не полный складской запас. */
    maxQuantity: number;
    /** Допустимая прибавка при повторной покупке и большом остатке, до 99. */
    maxAdditional?: number;
};

type PurchaseInput = {
    productId: string;
    size?: string;
    quantity: number;
    inCart: number;
};

const MAX_PRODUCT_ID_LENGTH = 64;
const MAX_SIZE_LENGTH = 32;

function parseInput(input: unknown): PurchaseInput | null {
    if (typeof input !== "object" || input === null) {
        return null;
    }

    const { productId, size, quantity, inCart = 0 } = input as Record<string, unknown>;

    if (
        typeof productId !== "string" ||
        productId.length === 0 ||
        productId.length > MAX_PRODUCT_ID_LENGTH
    ) {
        return null;
    }

    if (
        size !== undefined &&
        (typeof size !== "string" || size.length === 0 || size.length > MAX_SIZE_LENGTH)
    ) {
        return null;
    }

    if (
        typeof quantity !== "number" ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_ITEM_QUANTITY
    ) {
        return null;
    }

    if (typeof inCart !== "number" || !Number.isSafeInteger(inCart) || inCart < 0) {
        return null;
    }

    return { productId, size, quantity, inCart };
}

/**
 * Проверяет наличие товара перед добавлением в корзину.
 *
 * Возвращает актуальное состояние и допустимое количество. `null` означает
 * некорректный ввод или неизвестный товар либо размер. Действие только читает
 * данные, поэтому его повторный вызов безопасен.
 */
export async function validatePurchase(input: unknown): Promise<PurchaseCheck | null> {
    const parsed = parseInput(input);

    if (!parsed) {
        return null;
    }

    const product = await prisma.product.findUnique({
        where: { id: parsed.productId },
        select: {
            stock: true,
            preorder: true,
            variants: { select: { size: true } },
        },
    });

    if (!product) {
        return null;
    }

    if (parsed.size !== undefined && !product.variants.some(({ size }) => size === parsed.size)) {
        return null;
    }

    const result: PurchaseCheck = {
        availability: getProductAvailability(product),
        maxQuantity: getMaxPurchasableQuantity(product),
    };

    // Предел строки не показывает, сколько ещё доступно в других размерах.
    // Возвращаем только ограниченную прибавку, а не полный остаток склада.
    if (product.stock >= MAX_ITEM_QUANTITY && parsed.inCart > 0) {
        result.maxAdditional = Math.min(
            parsed.quantity,
            Math.max(0, product.stock - parsed.inCart),
        );
    }

    return result;
}
