"use server";
import { revalidatePath } from "next/cache";
import { sessionDigest, trustedRequest } from "@/shared/api/customerSession";
import { prisma } from "@/shared/api/prisma";
import { changeAddress, type AddressResult } from "./repository";

export async function updateAddresses(_: AddressResult, form: FormData): Promise<AddressResult> {
    if (!(await trustedRequest())) return "denied";
    try {
        const result = await changeAddress(prisma, await sessionDigest(), form);
        if (result === "deleted" || result === "saved") {
            revalidatePath("/account");
            revalidatePath("/checkout");
        }
        return result;
    } catch {
        return "unavailable";
    }
}
