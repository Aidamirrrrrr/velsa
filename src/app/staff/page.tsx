import type { Metadata } from "next";
import { connection } from "next/server";
import { Staff } from "@/features/staff";

export const metadata: Metadata = {
    title: "Рабочий кабинет",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function StaffRoute({ searchParams }: PageProps<"/staff">) {
    await connection();
    return <Staff query={await searchParams} />;
}
