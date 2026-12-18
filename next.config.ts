import type { NextConfig } from "next";

import { CUSTOMER_HEADERS, SECURITY_HEADERS } from "./src/shared/config/securityHeaders";

const nextConfig: NextConfig = {
    output: "standalone",
    poweredByHeader: false,
    // В dev Next по умолчанию печатает аргументы серверных действий, включая секрет входа.
    logging: { serverFunctions: false },
    reactStrictMode: true,
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [...SECURITY_HEADERS],
            },
            { source: "/login/:path*", headers: [...CUSTOMER_HEADERS] },
            { source: "/account/:path*", headers: [...CUSTOMER_HEADERS] },
            { source: "/staff/:path*", headers: [...CUSTOMER_HEADERS] },
            { source: "/checkout/:path*", headers: [...CUSTOMER_HEADERS] },
            { source: "/cart/:path*", headers: [...CUSTOMER_HEADERS] },
        ];
    },
};

export default nextConfig;
