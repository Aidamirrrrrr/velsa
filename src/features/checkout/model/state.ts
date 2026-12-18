import type { CheckoutErrors } from "./validation";

/** Состояние формы оформления заказа. */
export type CheckoutState = {
    status: "idle" | "success" | "error";
    /** Номер созданного заказа при успехе. */
    orderId?: number;
    message?: string;
    errors?: CheckoutErrors;
    values?: { name: string; phone: string; comment: string; consent: boolean };
};

export const initialCheckoutState: CheckoutState = { status: "idle" };
