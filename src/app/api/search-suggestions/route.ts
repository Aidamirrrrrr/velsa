import {
    getProductSearchSuggestions,
    normalizeSearchSuggestionQuery,
} from "@/features/product-search";

const HEADERS = {
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
};

function jsonResponse(body: unknown): Response {
    return Response.json(body, { headers: HEADERS });
}

/** Возвращает ограниченные публичные подсказки для поиска в шапке. */
export async function GET(request: Request): Promise<Response> {
    const values = new URL(request.url).searchParams.getAll("q");
    if (values.length !== 1) {
        return jsonResponse({ suggestions: [] });
    }

    const query = normalizeSearchSuggestionQuery(values[0]);
    if (!query) {
        return jsonResponse({ suggestions: [] });
    }

    const { products } = await getProductSearchSuggestions(query);
    return jsonResponse({
        suggestions: products.slice(0, 5).map(({ id, href, name }) => ({ id, href, name })),
    });
}
