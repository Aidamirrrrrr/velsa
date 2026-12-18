"use server";

import { createHash } from "node:crypto";

import { getClientIp } from "@/shared/api/clientAddress";
import { acceptedVersion } from "@/shared/api/legal";

import { prisma } from "@/shared/api/prisma";
import { withSqliteBusyRetry } from "@/shared/api/sqliteRetry";

import { resolveCallbackSource } from "../model/sources";
import type { CallbackState } from "../model/state";
import { normalizePhone, validateCallback } from "../model/validation";
import { allowCallbackRequest } from "./rateLimit";

const DEDUPE_WINDOW_MS = 60 * 1000;

/** Код Prisma для нарушения уникального ограничения. */
const UNIQUE_VIOLATION = "P2002";

function isUniqueViolation(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === UNIQUE_VIOLATION
    );
}

/**
 * Принимает заявку на обратный звонок: проверяет поля, ограничивает частоту
 * и сохраняет обращение. Повторная отправка того же номера в течение минуты
 * не создаёт дубль благодаря уникальному ключу.
 */
export async function requestCallback(
    _previous: CallbackState,
    formData: FormData,
): Promise<CallbackState> {
    if (!(formData instanceof FormData))
        return { status: "error", message: "Обновите страницу и повторите попытку." };
    const policyVersion = acceptedVersion(formData);
    if (formData.get("consent") === "on" && !policyVersion)
        return {
            status: "error",
            message: "Перед отправкой откройте актуальную политику и обновите страницу.",
        };
    const name = String(formData.get("name") ?? "");
    const phoneInput = String(formData.get("phone") ?? "");
    const city = String(formData.get("city") ?? "").trim();
    const companyInput = String(formData.get("company") ?? "");
    const emailInput = String(formData.get("email") ?? "");
    const message = String(formData.get("message") ?? "").trim();
    const company = companyInput.trim();
    const email = emailInput.trim().toLowerCase();
    const consent = formData.get("consent") === "on";
    const source = resolveCallbackSource(formData.get("source"));

    const values = {
        name,
        phone: phoneInput,
        city,
        company: companyInput,
        email: emailInput,
        message,
        consent,
    };
    const errors = validateCallback({
        name,
        phone: phoneInput,
        city,
        company,
        email,
        message,
        source,
        consent,
    });
    if (Object.keys(errors).length > 0) {
        return {
            status: "error",
            errors,
            values,
        };
    }

    const ip = await getClientIp();
    if (!allowCallbackRequest(ip)) {
        return {
            status: "error",
            message: "Слишком много заявок за короткое время. Попробуйте позже или позвоните нам.",
            values,
        };
    }

    const phone = normalizePhone(phoneInput);
    const bucket = Math.floor(Date.now() / DEDUPE_WINDOW_MS);
    const dedupeValue =
        source === "partners" || source === "designers"
            ? `${source}:${phone}:${bucket}`
            : `${phone}:${bucket}`;
    const dedupeKey = createHash("sha256").update(dedupeValue).digest("hex");

    try {
        await withSqliteBusyRetry(() =>
            prisma.callbackRequest.create({
                data: {
                    name: name.trim(),
                    phone,
                    city: city || null,
                    company: source === "partners" || source === "designers" ? company : null,
                    email: source === "partners" || source === "designers" ? email : null,
                    consent: true,
                    policyVersion,
                    message:
                        source === "partners" || source === "designers" ? message || null : null,
                    source,
                    dedupeKey,
                },
            }),
        );
    } catch (error) {
        if (isUniqueViolation(error)) {
            return {
                status: "success",
                message: "Заявка уже принята. Специалист Velsa перезвонит в течение рабочего дня.",
            };
        }
        return {
            status: "error",
            message: "Не удалось сохранить заявку. Повторите попытку позже.",
            values,
        };
    }

    return {
        status: "success",
        message: "Спасибо! Специалист Velsa перезвонит в течение рабочего дня.",
    };
}
