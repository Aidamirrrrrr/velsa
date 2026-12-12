import { permanentRedirect } from "next/navigation";

import { CONTACTS_PATH } from "@/shared/config/supportPath";

/** Старые закладки ведут к разделу компании без переноса параметров запроса. */
export function GET() {
    permanentRedirect(CONTACTS_PATH);
}
