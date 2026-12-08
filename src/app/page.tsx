import type { Metadata } from "next";
import { connection } from "next/server";

import { getHomeProductCarousels, HomePage } from "@/views/home";

export const metadata: Metadata = {
    title: { absolute: "Velsa — матрасы от производителя" },
    description:
        "Матрасы, топперы и подушки от производителя Velsa: ортопедические модели стандартных и нестандартных размеров, собственное производство полного цикла.",
    alternates: { canonical: "/" },
};

export default async function Page() {
    await connection();
    const productCarousels = await getHomeProductCarousels();

    return <HomePage productCarousels={productCarousels} />;
}
