import type { ProductCardProduct } from "@/entities/product";

export const compareLimit = 4;
export function normalizeSelection(input: unknown): string[] {
    if (!Array.isArray(input)) return [];
    const ids = new Set<string>();
    for (const id of input) {
        if (typeof id === "string" && /^[a-z0-9_-]{1,64}$/i.test(id)) ids.add(id);
        if (ids.size >= compareLimit) break;
    }
    return [...ids];
}
export function changeSelection(ids: string[], id: string) {
    return ids.includes(id) ? ids.filter((item) => item !== id) : normalizeSelection([...ids, id]);
}
export function comparisonPrice(sizes: ProductCardProduct["sizes"], size: string) {
    return sizes.find((v) => v.value === size)?.price ?? null;
}
