import type { NextConfig } from "next";

const securityHeaders = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
    },
];

const customerHeaders = [
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "Cache-Control", value: "private, no-store" },
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
    {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'none'; form-action 'self'; base-uri 'self'",
    },
];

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
                headers: securityHeaders,
            },
            { source: "/login/:path*", headers: customerHeaders },
            { source: "/account/:path*", headers: customerHeaders },
            { source: "/staff/:path*", headers: customerHeaders },
            { source: "/checkout/:path*", headers: customerHeaders },
            { source: "/cart/:path*", headers: customerHeaders },
        ];
    },
};

export default nextConfig;
