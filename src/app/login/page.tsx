import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AuthShell, currentCustomer, LoginPanel, loginMode } from "@/features/customer-auth";

const title = "Вход в кабинет";
const description = "Вход и регистрация в личном кабинете Velsa по одноразовой ссылке из письма.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/login" },
    openGraph: { type: "website", title, description, url: "/login" },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function LoginRoute() {
    await connection();
    if (await currentCustomer()) redirect("/account");
    return (
        <AuthShell label={title} href="/login">
            <LoginPanel mode={loginMode()} />
        </AuthShell>
    );
}
