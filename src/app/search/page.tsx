import type { Metadata } from "next";

import {
    getProductSearchResults,
    normalizeSearchQuery,
    searchFilters,
} from "@/features/product-search";
import { SearchResultsPage } from "@/views/search-results";

type SearchPageProps = {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

/** Метаданные динамической выдачи; поисковые запросы не индексируются. */
export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
    const { q } = await searchParams;
    const query = normalizeSearchQuery(q);
    const title = query ? `Поиск «${query}» — Velsa` : "Поиск по сайту — Velsa";
    const description = query
        ? `Результаты поиска товаров Velsa по запросу «${query}».`
        : "Поиск товаров в каталоге Velsa.";

    return {
        title,
        description,
        alternates: { canonical: "/search" },
        robots: { index: false, follow: true },
        openGraph: {
            type: "website",
            title,
            description,
            url: "/search",
        },
    };
}

/** Выполняет серверный поиск товаров и передаёт результат представлению. */
export default async function SearchPage({ searchParams }: SearchPageProps) {
    const params = await searchParams;
    const { q } = params;
    const { query, products } = await getProductSearchResults(q);

    return <SearchResultsPage query={query} products={products} filters={searchFilters(params)} />;
}
