import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Workspace } from "@/features/customer-workspace";
import { AuthShell, currentCustomer, AccountPanel } from "@/features/customer-auth";

const title = "Личный кабинет";
const description = "Ваши личные данные в Velsa: профиль, история заказов и адреса доставки.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/account" },
    openGraph: { type: "website", title, description, url: "/account" },
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function AccountRoute({ searchParams }: PageProps<"/account">) {
    await connection();
    const profile = await currentCustomer();
    if (!profile) redirect("/login");
    return (
        <AuthShell label={title} href="/account">
            <AccountPanel profile={profile} />
            <Workspace page={Number((await searchParams).page)} />
        </AuthShell>
    );
}
