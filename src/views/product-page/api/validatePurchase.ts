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
    maxQuantity: number;
};

type PurchaseInput = {
    productId: string;
    size?: string;
    quantity: number;
};

const MAX_PRODUCT_ID_LENGTH = 64;
const MAX_SIZE_LENGTH = 32;

function parseInput(input: unknown): PurchaseInput | null {
    if (typeof input !== "object" || input === null) {
        return null;
    }

    const { productId, size, quantity } = input as Record<string, unknown>;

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

    return { productId, size, quantity };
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

    return {
        availability: getProductAvailability(product),
        maxQuantity: getMaxPurchasableQuantity(product),
    };
}
