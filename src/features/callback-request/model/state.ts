import type { CallbackErrors } from "./validation";

/** Состояние формы обратного звонка. */
export type CallbackState = {
    status: "idle" | "success" | "error";
    message?: string;
    errors?: CallbackErrors;
    values?: { name: string; phone: string };
};

/** Начальное состояние формы до первой отправки. */
export const initialCallbackState: CallbackState = { status: "idle" };
