export type HeaderEntry = { key: string; value: string };

/**
 * Срок действия HSTS, секунд. Начальное значение 5 минут: HTTPS на VPS ещё настраивается (#35),
 * а длинный срок с `includeSubDomains` закрепил бы HTTPS в браузерах при любой ошибке сертификата.
 * После проверки HTTPS на проде поднимите до 31_536_000 и добавьте `includeSubDomains` (см. ADR 0005).
 */
export const HSTS_MAX_AGE = 300;

/**
 * Базовая CSP без `script-src` и `style-src`: Next выводит inline-скрипты гидратации и
 * JSON-LD, строгая политика потребует nonce и динамического рендеринга всех страниц.
 */
export const BASELINE_CSP =
    "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";

/** Строгая политика `/login`, `/account`, `/staff`, `/checkout` и `/cart`. */
export const CUSTOMER_CSP =
    "frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'";

/** Заголовки для всех ответов. `preload` в HSTS не включается без решения владельца. */
export const SECURITY_HEADERS: readonly HeaderEntry[] = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Strict-Transport-Security", value: `max-age=${HSTS_MAX_AGE}` },
    { key: "Content-Security-Policy", value: BASELINE_CSP },
];

/** Дополнительные заголовки персональных страниц; идут после общих и заменяют их значения. */
export const CUSTOMER_HEADERS: readonly HeaderEntry[] = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "Cache-Control", value: "private, no-store" },
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
    { key: "Content-Security-Policy", value: CUSTOMER_CSP },
];
