import type { Metadata } from "next";
import localFont from "next/font/local";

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
    robots: {
        index: true,
        follow: true,
    },
    openGraph: {
        type: "website",
        locale: "ru_RU",
        siteName: "Velsa",
        title: "Velsa — матрасы от производителя",
        description:
            "Матрасы, топперы и подушки собственного производства. Ортопедические матрасы стандартных и нестандартных размеров.",
    },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="ru" className={`${inter.variable} ${onest.variable}`}>
            <body>
                <Providers>
                    <a className="app-skip-link" href="#main">
                        К содержимому
                    </a>
                    <Header />
                    <main id="main" tabIndex={-1}>
                        {children}
                    </main>
                    <Footer />
                </Providers>
            </body>
        </html>
    );
}
