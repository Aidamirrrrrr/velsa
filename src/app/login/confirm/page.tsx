import type { Metadata } from "next";
import { connection } from "next/server";

import { AuthShell, ConfirmPanel } from "@/features/customer-auth";

const title = "Подтверждение входа";
const description = "Подтверждение входа в Velsa в браузере, где вы запросили письмо.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/login/confirm" },
    openGraph: { type: "website", title, description, url: "/login/confirm" },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function ConfirmRoute() {
    await connection();

    return (
        <AuthShell label={title} href="/login/confirm">
            <ConfirmPanel />
        </AuthShell>
    );
}
