import type { IconName } from "@/shared/ui";

/** Контактные данные магазина, общие для шапки и футера. */
export const contacts = {
    email: "velsa-matrases@mail.ru",
    emailHref: "mailto:velsa-matrases@mail.ru",
    phone: "8 800 000-00-00",
    phoneHref: "tel:+78000000000",
} as const;

export type SocialLink = {
    href: string;
    label: string;
    icon: IconName;
};

/**
 * Социальные сети магазина в порядке макета.
 * Адреса-заглушки уточняются при подготовке к запуску.
 */
export const socialLinks: SocialLink[] = [
    { href: "https://max.ru", label: "Макс", icon: "social-max" },
    { href: "https://t.me", label: "Telegram", icon: "social-tg" },
    { href: "https://wa.me/78000000000", label: "WhatsApp", icon: "social-whatsapp" },
    { href: "https://ru.ru", label: "Ru", icon: "social-ru" },
    { href: "https://vk.com", label: "ВКонтакте", icon: "social-vk" },
];
