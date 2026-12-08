import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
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
    <html lang="ru" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
