import { B2bCollaborationPage } from "@/widgets/b2b-collaboration-page";

import { partnersPageContent } from "../config/content";

/** Серверная страница для оптовых клиентов Velsa. */
export function PartnersPage() {
    return <B2bCollaborationPage {...partnersPageContent} />;
}
