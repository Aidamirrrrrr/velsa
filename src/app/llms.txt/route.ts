import { INDEXABLE_PAGES, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/shared/config";
import { buildLlmsTxt } from "@/shared/lib/seo";

/** Содержимое не зависит от запроса: файл собирается при сборке. */
export const dynamic = "force-static";

/**
 * Проверяемые факты о магазине. Контакты сюда не входят, пока в конфигурации
 * стоят адреса-заглушки: ассистенты не должны цитировать неверный телефон.
 */
const FACTS = [
    "Velsa — интернет-магазин производителя матрасов.",
    "Ассортимент: матрасы, топперы и подушки собственного производства.",
    "Ортопедические матрасы выпускаются в стандартных и нестандартных размерах.",
    "Цены указаны в рублях.",
] as const;

export function GET(): Response {
    const body = buildLlmsTxt({
        siteUrl: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        facts: FACTS,
        pages: INDEXABLE_PAGES,
    });

    return new Response(body, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}
