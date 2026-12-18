"use server";
import { prisma } from "@/shared/api/prisma";
import { normalizeSelection, compareLimit } from "@/features/compare/selection";
import { mapProductToCard } from "@/entities/product";

/** Как и у публичной страницы товара, источником является текущий каталог. */
export async function loadComparison(input: unknown) {
    if (!Array.isArray(input) || !input.length || input.length > compareLimit) return null;
    const ids = normalizeSelection(input);
    if (ids.length !== input.length) return null;
    const products = await prisma.product.findMany({
        where: { id: { in: ids } },
        include: { variants: true, category: { select: { name: true } } },
    });
    const byId = new Map(products.map((product) => [product.id, product]));
    return ids.flatMap((id) => {
        const product = byId.get(id);
        return product ? [{ ...mapProductToCard(product), category: product.category.name }] : [];
    });
}
