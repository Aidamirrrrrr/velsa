"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/shared/api/prisma";
import { trustedRequest, sessionDigest } from "@/shared/api/customerSession";
import { transition, type Result } from "./repository";

export async function changeStatus(_: Result, data: FormData): Promise<Result> {
    if (!(await trustedRequest())) return "denied";
    try {
        const result = await transition(prisma, await sessionDigest(), data);
        if (result === "ok" || result === "stale") {
            revalidatePath("/staff");
            revalidatePath("/account");
        }
        return result;
    } catch {
        return "unavailable";
    }
}
