import type { MetadataRoute } from "next";

/**
 * Пути, которые не нужны в поиске: API, персональные и транзакционные страницы.
 * Они закрыты для всех агентов, включая AI-краулеры.
 */
export const DISALLOWED_PATHS = [
    "/api/",
    "/cart",
    "/checkout",
    "/account",
    "/login",
    "/favorites",
] as const;

/**
 * AI-агенты поиска и ответов: обходят сайт, когда пользователь ассистента ищет
 * или открывает страницу. Разрешены — от них зависит, процитирует ли ассистент магазин.
 */
export const AI_SEARCH_AGENTS = [
    "OAI-SearchBot",
    "ChatGPT-User",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Perplexity-User",
] as const;

/**
 * AI-краулеры для обучения моделей. Разрешены решением ADR 0004: контент каталога
 * публичный, а присутствие в знаниях моделей помогает ассистентам рекомендовать магазин.
 * Чтобы запретить обучение, достаточно заменить для этой группы `allow` на `disallow: "/"`.
 */
export const AI_TRAINING_AGENTS = [
    "GPTBot",
    "ClaudeBot",
    "Google-Extended",
    "Applebot-Extended",
    "CCBot",
] as const;

/** Строит правила robots.txt для адреса сайта без завершающего слэша. */
export function buildRobots(siteUrl: string): MetadataRoute.Robots {
    const disallow = [...DISALLOWED_PATHS];

    return {
        rules: [
            { userAgent: "*", allow: "/", disallow },
            { userAgent: [...AI_SEARCH_AGENTS], allow: "/", disallow },
            { userAgent: [...AI_TRAINING_AGENTS], allow: "/", disallow },
        ],
        sitemap: `${siteUrl}/sitemap.xml`,
    };
}
