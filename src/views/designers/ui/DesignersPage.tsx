import { B2bCollaborationPage } from "@/widgets/b2b-collaboration-page";

import { designersPageContent } from "../config/content";

/** Серверная страница для дизайнеров. */
export function DesignersPage() {
    return <B2bCollaborationPage {...designersPageContent} />;
}
