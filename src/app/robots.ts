import type { MetadataRoute } from "next";

import { SITE_URL } from "@/shared/config";
import { buildRobots } from "@/shared/lib/seo";

export default function robots(): MetadataRoute.Robots {
    return buildRobots(SITE_URL);
}
