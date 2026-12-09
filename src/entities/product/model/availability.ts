import { MAX_ITEM_QUANTITY } from "@/shared/config";

/** Состояние наличия товара, вычисленное из остатка и признака предзаказа. */
export type ProductAvailability = "in_stock" | "preorder" | "out_of_stock";

/** Поля товара, из которых вычисляется наличие. */
export type ProductAvailabilitySource = {
    stock: number;
    preorder: boolean;
};

/** Подписи состояний наличия для интерфейса. */
export const PRODUCT_AVAILABILITY_LABELS: Record<ProductAvailability, string> = {
    in_stock: "В наличии",
    preorder: "Под заказ",
    out_of_stock: "Нет в наличии",
};

/**
 * Вычисляет состояние наличия: положительный остаток важнее признака
 * предзаказа, нулевой остаток без предзаказа означает недоступность.
 */
export function getProductAvailability({
    stock,
    preorder,
}: ProductAvailabilitySource): ProductAvailability {
    if (stock > 0) {
        return "in_stock";
    }
    return preorder ? "preorder" : "out_of_stock";
}

/** Сколько единиц товара можно добавить в корзину за один раз. */
export function getMaxPurchasableQuantity(source: ProductAvailabilitySource): number {
    if (source.stock > 0) {
        return Math.min(source.stock, MAX_ITEM_QUANTITY);
    }
    return source.preorder ? MAX_ITEM_QUANTITY : 0;
}

/** Можно ли добавить товар в корзину. */
export function isPurchasable(availability: ProductAvailability): boolean {
    return availability !== "out_of_stock";
}
