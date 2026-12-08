import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/**
 * Базовый RTK Query API.
 * Эндпоинты добавляются через `baseApi.injectEndpoints` в соответствующих слайсах.
 */
export const baseApi = createApi({
    reducerPath: "api",
    baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
    tagTypes: ["Product", "Category", "Cart", "Order"],
    endpoints: () => ({}),
});
