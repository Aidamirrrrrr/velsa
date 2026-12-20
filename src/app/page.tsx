import { connection } from "next/server";

import { SITE_URL } from "@/shared/config";
import {
    buildOrganizationJsonLd,
    buildPageMetadata,
    buildWebSiteJsonLd,
    serializeJsonLd,
} from "@/shared/lib/seo";
import { getHomeProductCarousels, HomePage } from "@/views/home";

export const metadata = buildPageMetadata({
    path: "/",
    title: { absolute: "Velsa — матрасы от производителя" },
    description:
        "Матрасы, топперы и подушки от производителя Velsa: ортопедические модели стандартных и нестандартных размеров, собственное производство полного цикла.",
});

export default async function Page() {
    await connection();
    const productCarousels = await getHomeProductCarousels();

    return (
        <>
            {[buildOrganizationJsonLd(SITE_URL), buildWebSiteJsonLd(SITE_URL)].map((data) => (
                <script
                    key={data["@type"]}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
                />
            ))}
            <HomePage productCarousels={productCarousels} />
        </>
    );
}
