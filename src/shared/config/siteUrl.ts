/** Название магазина в метаданных, llms.txt и разметке. */
export const SITE_NAME = "Velsa";

/** Краткое описание магазина: используется в метаданных и llms.txt. */
export const SITE_DESCRIPTION =
    "Матрасы, топперы и подушки собственного производства. Ортопедические матрасы стандартных и нестандартных размеров.";

/** Адрес для локальной разработки, если `NEXT_PUBLIC_SITE_URL` не задан. */
export const DEFAULT_SITE_URL = "http://localhost:3000";

const SITE_URL_ENV = "NEXT_PUBLIC_SITE_URL";

/**
 * Проверяет и нормализует адрес сайта: абсолютный `http`/`https` URL без пути
 * и завершающего слэша. Пустое значение заменяется адресом для разработки.
 *
 * @throws {Error} если значение не абсолютный `http`/`https` URL или содержит путь, query или hash.
 */
export function resolveSiteUrl(raw: string | undefined): string {
    const value = raw?.trim();
    if (!value) {
        return DEFAULT_SITE_URL;
    }

    let url: URL;
    try {
        url = new URL(value);
    } catch {
        throw new Error(`${SITE_URL_ENV} должен быть абсолютным URL, получено: "${value}"`);
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error(`${SITE_URL_ENV} должен использовать http или https, получено: "${value}"`);
    }
    if (url.pathname !== "/" || url.search || url.hash) {
        throw new Error(`${SITE_URL_ENV} должен быть корнем сайта без пути, получено: "${value}"`);
    }

    return url.origin;
}

/**
 * Адрес сайта для абсолютных ссылок: canonical, Open Graph, sitemap, robots и llms.txt.
 * `NEXT_PUBLIC_*` подставляется при сборке, поэтому значение одинаково на сервере и клиенте.
 */
export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
