import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { digest } from "@/shared/api/customerSession";
import { accountIdentity, sessionTag } from "@/shared/api/verifiedAccount";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";

export type RecordResult =
    "idle" | "denied" | "invalid" | "saved" | "duplicate" | "stale" | "unavailable";

export const productFields = {
    id: true,
    slug: true,
    name: true,
    description: true,
    categoryId: true,
    stock: true,
    price: true,
    firmness: true,
    heightCm: true,
    maxLoadKg: true,
    preorder: true,
    updatedAt: true,
    variants: {
        orderBy: [{ sortOrder: "asc" }, { size: "asc" }],
        select: { size: true, price: true, sortOrder: true },
    },
} satisfies Prisma.ProductSelect;

type Selected = Prisma.ProductGetPayload<{ select: typeof productFields }>;
export function toEditableProduct(row: Selected) {
    // Включаем остаток и все размеры: чужую правку или списание нельзя затереть старой формой.
    const { updatedAt, ...data } = row;
    return { ...data, revision: digest(JSON.stringify([updatedAt, data])) };
}
export type EditableProduct = ReturnType<typeof toEditableProduct>;

function plain(form: FormData, key: string, max: number) {
    const value = form.get(key) ?? "";
    if (
        typeof value !== "string" ||
        value.length > max ||
        /[<>\p{Cc}]/u.test(value.replace(/[\n\r]/g, ""))
    )
        return null;
    return value.replace(/\r\n?/g, "\n").trim();
}
function integer(raw: string | null, min = 1) {
    if (raw === null || !/^(?:0|[1-9]\d{0,9})$/.test(raw)) return null;
    const value = Number(raw);
    return value >= min && value <= 2147483647 ? value : null;
}

function readProduct(form: FormData) {
    const slug = plain(form, "slug", 64),
        name = plain(form, "name", 120),
        categoryId = plain(form, "categoryId", 64);
    const stock = integer(plain(form, "stock", 10), 0),
        height = plain(form, "heightCm", 10),
        load = plain(form, "maxLoadKg", 10);
    const description = plain(form, "description", 2000),
        firmness = plain(form, "firmness", 80);
    const lines = plain(form, "variants", 1500)?.split("\n"),
        preorder = form.get("preorder");
    if (
        !slug ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
        !name ||
        name.includes("\n") ||
        !categoryId ||
        stock === null ||
        height === null ||
        load === null ||
        (height && !integer(height)) ||
        (load && !integer(load)) ||
        description === null ||
        firmness === null ||
        firmness.includes("\n") ||
        !lines?.length ||
        lines.length > 30 ||
        form.get("confirm") !== "on" ||
        (preorder !== null && preorder !== "on")
    )
        return null;
    const variants: Array<{ size: string; price: number; sortOrder: number }> = [];
    for (const text of lines) {
        const match = /^([1-9]\d{0,2})\s*[xх×]\s*([1-9]\d{0,2}):\s*(\d{1,10})$/.exec(text.trim());
        if (!match) return null;
        const price = integer(match[3]),
            size = match[1] + "×" + match[2];
        if (!price || variants.some((row) => row.size === size)) return null;
        variants.push({ size, price, sortOrder: variants.length + 1 });
    }
    const record = {
        slug,
        name,
        description: description || null,
        categoryId,
        firmness: firmness || null,
        price: Math.min(...variants.map(({ price }) => price)),
        stock,
        preorder: preorder === "on",
        heightCm: integer(height),
        maxLoadKg: integer(load),
    };
    return { record, variants };
}

export async function writeStaffRecord(
    db: PrismaClient,
    hash: string | null,
    form: FormData,
): Promise<RecordResult> {
    if (
        !hash ||
        !(form instanceof FormData) ||
        form.get("sessionTag") !== sessionTag(hash, "staff")
    )
        return "denied";
    const op = form.get("op"),
        id = plain(form, "id", 64),
        requestId = plain(form, "requestId", 36);
    if (!requestId || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(requestId))
        return "invalid";
    return withSqliteBusyRetry(() =>
        db.$transaction(async (tx): Promise<RecordResult> => {
            const current = await accountIdentity(tx, hash);
            if (!current?.role) return "denied";
            if (await tx.staffEvent.findUnique({ where: { requestId }, select: { id: true } }))
                return "stale";
            const event = {
                requestId,
                actorId: current.customerId,
                role: current.role,
                previous: "",
            };
            if (op === "note") {
                const orderId = integer(id),
                    content = plain(form, "content", 500);
                if (!orderId || !content) return "invalid";
                if (!(await tx.order.count({ where: { id: orderId } }))) return "stale";
                await tx.orderNote.create({
                    data: { orderId, authorId: current.customerId, content, requestId },
                });
                await tx.staffEvent.create({
                    data: {
                        ...event,
                        action: "order.note",
                        entity: "order",
                        entityId: String(orderId),
                        next: "added",
                    },
                });
                return "saved";
            }
            if (op !== "create" && op !== "edit") return "invalid";
            const product = readProduct(form);
            if (
                !product ||
                !(await tx.category.count({ where: { id: product.record.categoryId } }))
            )
                return "invalid";
            const { record, variants } = product;
            let productId: string;
            if (op === "create") {
                if (await tx.product.count({ where: { slug: record.slug } })) return "duplicate";
                const result = await tx.product.create({
                    data: { ...record, variants: { create: variants } },
                    select: { id: true },
                });
                productId = result.id;
            } else {
                if (!id) return "invalid";
                const row = await tx.product.findUnique({ where: { id }, select: productFields });
                if (
                    !row ||
                    row.slug !== record.slug ||
                    toEditableProduct(row).revision !== form.get("revision")
                )
                    return "stale";
                await tx.product.update({ where: { id }, data: record });
                // Сохраняем ID оставшихся размеров. Подтверждённая форма заменяет только список вариантов.
                await tx.productVariant.deleteMany({
                    where: { productId: id, size: { notIn: variants.map((v) => v.size) } },
                });
                for (const item of variants)
                    await tx.productVariant.upsert({
                        where: { productId_size: { productId: id, size: item.size } },
                        update: { price: item.price, sortOrder: item.sortOrder },
                        create: { productId: id, ...item },
                    });
                productId = id;
            }
            await tx.staffEvent.create({
                data: {
                    ...event,
                    entity: "product",
                    entityId: productId,
                    action: "product." + op,
                    next: "saved",
                },
            });
            return "saved";
        }),
    );
}
