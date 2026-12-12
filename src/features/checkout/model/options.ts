export type CheckoutOptions = {
    sessionTag: string;
    offerVersion: string | null;
    addresses: Array<{ id: string; address: string }>;
    delivery: string[];
    payment: string[];
};
