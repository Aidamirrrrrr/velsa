import type { MetadataRoute } from "next";

import { INDEXABLE_PAGES, SITE_URL } from "@/shared/config";
import { buildSitemap } from "@/shared/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
    return buildSitemap(SITE_URL, INDEXABLE_PAGES);
}
