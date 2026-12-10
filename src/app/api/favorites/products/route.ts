import { getFavoriteProducts } from "@/views/favorites";

const MAX_BODY_BYTES = 16_384;

function badRequest(): Response {
    return Response.json(
        { error: "Некорректный запрос списка избранного." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
    );
}

/** Возвращает данные существующих товаров для переданного локального списка ID. */
export async function POST(request: Request): Promise<Response> {
    let body: string;
    try {
        body = await request.text();
    } catch {
        return badRequest();
    }

    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
        return Response.json(
            { error: "Список избранного слишком большой." },
            { status: 413, headers: { "Cache-Control": "no-store" } },
        );
    }

    let payload: unknown;
    try {
        payload = JSON.parse(body) as unknown;
    } catch {
        return badRequest();
    }

    if (
        typeof payload !== "object" ||
        payload === null ||
        !("productIds" in payload) ||
        !Array.isArray(payload.productIds)
    ) {
        return badRequest();
    }

    try {
        const products = await getFavoriteProducts(payload.productIds);
        return Response.json(
            { products },
            { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
        );
    } catch {
        return Response.json(
            { error: "Не удалось загрузить список избранного." },
            { status: 500, headers: { "Cache-Control": "no-store" } },
        );
    }
}
