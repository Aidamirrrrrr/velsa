"use server";

import { digest, sessionDigest, trustedRequest } from "@/shared/api/customerSession";
import { orderPreferences } from "./preferences";
import { getClientIp } from "@/shared/api/clientAddress";
import { acceptedVersion, legalDocument } from "@/shared/api/legal";

import { prisma } from "@/shared/api/prisma";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";
import { normalizePhone } from "@/shared/lib/contact";

import { buildOrder } from "../model/buildOrder";
import type { CheckoutState } from "../model/state";
import {
    isValidIdempotencyKey,
    parseCheckoutItems,
    validateCheckoutContact,
} from "../model/validation";
import { allowOrder } from "./orderLimiter";

const UNIQUE_VIOLATION = "P2002";

/** Ошибка расчёта заказа внутри транзакции: откатывает её и возвращается клиенту. */
class OrderRejected extends Error {}

function isUniqueViolation(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === UNIQUE_VIOLATION
    );
}

async function findOrderIdByKey(
    idempotencyKey: string,
    submissionHash: string,
): Promise<number | null> {
    const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        select: { id: true, submissionHash: true },
    });
    if (existing && existing.submissionHash !== submissionHash)
        throw new OrderRejected(
            "Состав попытки изменился. Проверьте уже оформленные заказы и обновите страницу.",
        );
    return existing?.id ?? null;
}

/**
 * Оформляет заказ из корзины.
 *
 * Проверяет контакты и состав, пересчитывает цены по базе и создаёт заказ
 * с позициями в одной транзакции. Повторная отправка с тем же ключом попытки
 * возвращает уже созданный заказ, а не создаёт дубль; при гонке двух запросов
 * дубль отсекает уникальный индекс `idempotencyKey`.
 */
export async function createOrder(
    _previous: CheckoutState,
    formData: FormData,
): Promise<CheckoutState> {
    if (!(formData instanceof FormData))
        return { status: "error", message: "Обновите страницу и повторите попытку." };
    const policyVersion = acceptedVersion(formData);
    const offerVersion = legalDocument("offer")?.version;
    const values = {
        name: String(formData.get("name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        comment: String(formData.get("comment") ?? ""),
        consent: formData.get("consent") === "on",
    };

    const errors = validateCheckoutContact(values);
    if (formData.get("offerConsent") !== "on")
        errors.offerConsent = "Для оформления примите условия публичной оферты.";
    if (Object.keys(errors).length > 0) {
        return { status: "error", errors, values };
    }

    const idempotencyKey = formData.get("idempotencyKey");
    const items = parseCheckoutItems(formData.get("items"));
    if (!isValidIdempotencyKey(idempotencyKey) || !items) {
        return {
            status: "error",
            message: "Не удалось прочитать состав заказа. Обновите страницу и попробуйте снова.",
            values,
        };
    }

    if (!policyVersion)
        return { status: "error", message: "Откройте актуальную политику и обновите страницу." };
    if (!offerVersion || formData.get("offerVersion") !== offerVersion)
        return { status: "error", message: "Проверьте актуальную оферту и обновите страницу." };
    const quotedTotals = formData.getAll("expectedTotal");
    const expectedTotal = quotedTotals[0];
    if (
        quotedTotals.length !== 1 ||
        typeof expectedTotal !== "string" ||
        !/^[1-9][0-9]{0,9}$/.test(expectedTotal) ||
        Number(expectedTotal) > 2147483647
    ) {
        return {
            status: "error",
            message: "Не удалось подтвердить сумму. Вернитесь в корзину и проверьте итог заказа.",
            values,
        };
    }
    const hash = await sessionDigest();
    if (hash && !(await trustedRequest()))
        return { status: "error", message: "Обновите страницу для проверки входа." };
    const submissionHash = digest(
        JSON.stringify([
            hash,
            items,
            values,
            policyVersion,
            offerVersion,
            expectedTotal,
            formData.get("delivery"),
            formData.get("payment"),
            formData.get("addressId"),
        ]),
    );
    try {
        const alreadyCreated = await findOrderIdByKey(idempotencyKey, submissionHash);
        if (alreadyCreated !== null) {
            return { status: "success", orderId: alreadyCreated };
        }

        if (!allowOrder(await getClientIp())) {
            return {
                status: "error",
                message:
                    "Слишком много заказов за короткое время. Попробуйте позже или позвоните нам.",
                values,
            };
        }

        const orderId = await withSqliteBusyRetry(() =>
            prisma.$transaction(async (tx) => {
                const preferences = await orderPreferences(tx, hash, formData);
                if (!preferences)
                    throw new OrderRejected(
                        "Условия или аккаунт изменились. Обновите страницу и проверьте данные.",
                    );
                const products = await tx.product.findMany({
                    where: { id: { in: items.map((item) => item.productId) } },
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        stock: true,
                        preorder: true,
                        variants: { select: { size: true, price: true } },
                    },
                });

                const built = buildOrder(items, products);
                if (!built.ok) {
                    throw new OrderRejected(built.message);
                }

                if (String(built.total) !== expectedTotal)
                    throw new OrderRejected(
                        "Цена изменилась. Вернитесь в корзину и удалите только позиции из этого заказа кнопками в их строках. Затем добавьте их заново из каталога. Перед оформлением оставьте отмеченными только нужные позиции.",
                    );
                const order = await tx.order.create({
                    data: {
                        idempotencyKey,
                        submissionHash,
                        ...preferences,
                        name: values.name.trim(),
                        phone: normalizePhone(values.phone),
                        comment: values.comment.trim() || null,
                        consent: true,
                        policyVersion,
                        offerVersion,
                        total: built.total,
                        items: { create: built.lines },
                    },
                    select: { id: true },
                });

                return order.id;
            }),
        );

        return { status: "success", orderId };
    } catch (error) {
        if (error instanceof OrderRejected) {
            return { status: "error", message: error.message, values };
        }
        if (isUniqueViolation(error)) {
            const orderId = await findOrderIdByKey(idempotencyKey, submissionHash).catch(
                () => null,
            );
            if (orderId !== null) {
                return { status: "success", orderId };
            }
        }

        return {
            status: "error",
            message: "Не удалось оформить заказ. Попробуйте ещё раз или позвоните нам.",
            values,
        };
    }
}
