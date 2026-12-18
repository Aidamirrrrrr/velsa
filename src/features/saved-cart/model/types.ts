import type { CartItem } from "@/entities/cart";

export type CartHeader = { tag: string; revision: string | null; expiresAt: string | null };
export type CartPreview = {
    items: CartItem[];
    unavailable: number;
    reduced: number;
    fingerprint: string;
};
export type CartCommand =
    | { op: "save"; lines: string }
    | { op: "preview" | "delete" }
    | { op: "restore"; fingerprint: string };
export type CartResult =
    | { status: "saved" | "deleted"; header: CartHeader }
    | { status: "preview" | "restored"; header: CartHeader; preview: CartPreview }
    | { status: "denied" | "stale" | "invalid" | "unavailable" };
