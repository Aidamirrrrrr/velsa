import type { Metadata } from "next";

import { HomePage } from "@/views/home";

export const metadata: Metadata = {
    title: { absolute: "Velsa — матрасы от производителя" },
    description:
        "Матрасы, топперы и подушки от производителя Velsa: ортопедические модели стандартных и нестандартных размеров, собственное производство полного цикла.",
    alternates: { canonical: "/" },
};

export default function Page() {
    return <HomePage />;
}
