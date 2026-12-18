import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";

/**
 * На границе #208 Nginx перезаписывает оба заголовка одним $remote_addr.
 * В открытом приложении и при неоднозначной цепочке используется общий лимит.
 */
export function trustedClientAddress(incoming: Pick<Headers, "get">, trust: boolean): string {
    const real = incoming.get("x-real-ip")?.trim();
    if (!trust || !real || !isIP(real) || incoming.get("x-forwarded-for")?.trim() !== real)
        return "shared";
    return isIP(real) === 6 ? new URL("http://[" + real + "]").hostname : real;
}

export async function getClientIp() {
    return trustedClientAddress(
        await headers(),
        process.env.VELSA_TRUST_EDGE === "nginx-overwrite",
    );
}

/** Адрес клиента для обработчика маршрута, у которого есть объект запроса. */
export function getRequestClientIp(request: Request): string {
    return trustedClientAddress(
        request.headers,
        process.env.VELSA_TRUST_EDGE === "nginx-overwrite",
    );
}
