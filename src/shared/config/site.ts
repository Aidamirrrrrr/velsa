import type { IconName } from "@/shared/ui";
import { CONTACTS_PATH } from "./supportPath";

export type SocialLink = { href: string; label: string; icon: IconName };
const sample = "8 800 000-00-00";

/** Не превращаем ссылки из чернового макета в реальные каналы production. */
export function storeContacts(raw: string | undefined, preview = false, publicAddress?: string) {
    const email =
        publicAddress &&
        publicAddress.length <= 254 &&
        /^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(publicAddress)
            ? publicAddress
            : preview
              ? "velsa-matrases@mail.ru"
              : "";
    const emailHref = email ? "mailto:" + email : CONTACTS_PATH;
    const number = raw && /^\+7[3489]\d{9}$/.test(raw) && raw !== "+78000000000" ? raw : null;
    const formatted = number?.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, "+7 ($1) $2-$3-$4");
    return {
        email: email || "Варианты связи",
        emailHref,
        hasEmail: !!email,
        hasPhone: !!number || preview,
        hasConfiguredPhone: !!number,
        phone: formatted ?? (preview ? sample : email ? "Написать нам" : "Варианты связи"),
        phoneHref: number ? "tel:" + number : preview ? "tel:+78000000000" : emailHref,
    };
}

export function storeSocials(raw: string | undefined, preview = false): SocialLink[] {
    const links: SocialLink[] = [];
    if (!raw || raw.length > 3000) {
        return preview
            ? [
                  { href: "https://max.ru", label: "Макс", icon: "social-max" },
                  { href: "https://t.me", label: "Telegram", icon: "social-tg" },
                  { href: "https://wa.me/78000000000", label: "WhatsApp", icon: "social-whatsapp" },
                  { href: "https://ru.ru", label: "Ru", icon: "social-ru" },
                  { href: "https://vk.com", label: "ВКонтакте", icon: "social-vk" },
              ]
            : [];
    }
    try {
        const data = JSON.parse(raw);
        for (const [domain, label, icon] of [
            ["max.ru", "Макс", "social-max"],
            ["t.me", "Telegram", "social-tg"],
            ["wa.me", "WhatsApp", "social-whatsapp"],
            ["rutube.ru", "Rutube", "social-ru"],
            ["vk.com", "ВКонтакте", "social-vk"],
        ] as const) {
            const rawLink = data?.[domain];
            if (typeof rawLink !== "string" || !rawLink.startsWith("https://" + domain + "/"))
                continue;
            const url = new URL(rawLink);
            if (
                url.hostname !== domain ||
                url.port ||
                url.username ||
                url.password ||
                url.search ||
                url.hash ||
                url.pathname === "/" ||
                url.pathname === "/78000000000"
            )
                continue;
            links.push({ href: url.href, label, icon });
        }
        return links;
    } catch {
        return [];
    }
}

const preview = process.env.NODE_ENV !== "production";
export const contacts = storeContacts(
    process.env.NEXT_PUBLIC_VELSA_PHONE,
    preview,
    process.env.NEXT_PUBLIC_VELSA_EMAIL,
);
export const socialLinks = storeSocials(process.env.NEXT_PUBLIC_VELSA_SOCIALS, preview);
