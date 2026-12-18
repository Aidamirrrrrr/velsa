import type { Metadata } from "next";
import { connection } from "next/server";
import { legalDocument, parseDocument } from "@/shared/api/legal";
import { CookieNotice } from "@/shared/ui/consent/CookieNotice";
import { PolicyContext } from "@/shared/ui/consent/ConsentField";
import localFont from "next/font/local";

import { ComparisonNotice } from "@/features/compare";
import { Footer } from "@/widgets/footer";
import { Header } from "@/widgets/header";

import { SITE_URL } from "@/shared/config";

import { Providers } from "./providers";
import "./globals.css";

const inter = localFont({
    src: "../../public/fonts/Inter-Variable.ttf",
    variable: "--font-inter-family",
    weight: "100 900",
    display: "swap",
});

const onest = localFont({
    src: "../../public/fonts/Onest-Variable.ttf",
    variable: "--font-onest-family",
    weight: "100 900",
    display: "swap",
});

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: "Velsa — матрасы от производителя",
        template: "%s — Velsa",
    },
    description:
        "Матрасы, топперы и подушки собственного производства. Ортопедические матрасы стандартных и нестандартных размеров.",
    applicationName: "Velsa",
    openGraph: {
        type: "website",
        locale: "ru_RU",
        siteName: "Velsa",
        title: "Velsa — матрасы от производителя",
        description:
            "Матрасы, топперы и подушки собственного производства. Ортопедические матрасы стандартных и нестандартных размеров.",
    },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
    await connection();
    const version = legalDocument("privacy")?.version ?? null;
    const cookieVersion = parseDocument(process.env.VELSA_COOKIES_JSON)?.version;
    return (
        <html lang="ru" className={`${inter.variable} ${onest.variable}`}>
            <body>
                <Providers>
                    <PolicyContext value={version}>
                        <a className="app-skip-link" href="#main">
                            К содержимому
                        </a>
                        <Header />
                        <main id="main" tabIndex={-1}>
                            {children}
                        </main>
                        <Footer />
                        <ComparisonNotice />
                        {cookieVersion && <CookieNotice version={cookieVersion} />}
                    </PolicyContext>
                </Providers>
            </body>
        </html>
    );
}
