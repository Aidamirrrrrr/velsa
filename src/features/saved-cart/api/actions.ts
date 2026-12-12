"use server";
import { sessionDigest, trustedRequest } from "@/shared/api/customerSession";
import { prisma } from "@/shared/api/prisma";
import { executeCart } from "./repository";
import type { CartCommand, CartHeader, CartResult } from "../model/types";

export async function changeSavedCart(
    header: CartHeader,
    command: CartCommand,
): Promise<CartResult> {
    if (!(await trustedRequest())) return { status: "denied" };
    try {
        return await executeCart(prisma, await sessionDigest(), header, command);
    } catch {
        return { status: "unavailable" };
    }
}
