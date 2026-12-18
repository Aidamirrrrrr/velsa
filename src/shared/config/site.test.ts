import { describe, it, expect } from "vitest";
import { storeContacts, storeSocials } from "./site";
describe("Контакты перед запуском", () => {
    it("отличает настроенный телефон от демонстрационного даже в предпросмотре", () => {
        for (const raw of [undefined, "+78000000000", "демо"])
            expect(storeContacts(raw, true)).toMatchObject({
                hasPhone: true,
                hasConfiguredPhone: false,
            });
        expect(storeContacts("+79000000001").hasConfiguredPhone).toBe(true);
    });
    it("вне режима макета не публикует тестовый телефон или ссылки на главные страницы площадок", () => {
        for (const raw of [undefined, "+78000000000", "tel:123", "демо"])
            expect(storeContacts(raw)).toMatchObject({
                hasPhone: false,
                hasEmail: false,
                phoneHref: "/about#about-contacts",
            });
        expect(storeContacts(undefined, false, "test@example.test")).toMatchObject({
            hasEmail: true,
            phoneHref: "mailto:test@example.test",
        });
        expect(storeContacts(undefined, false, "name@example.test?body=1")).toMatchObject({
            hasEmail: false,
        });
        expect(storeSocials(undefined)).toEqual([]);
        expect(
            storeSocials(
                '{"t.me":"https://t.me/","vk.com":"https://vk.com.test/demo","wa.me":"https://wa.me/78000000000"}',
            ),
        ).toEqual([]);
    });
    it("работает с указанными адресами и не выводит произвольный протокол", () => {
        expect(storeContacts("+79000000001")).toMatchObject({
            hasPhone: true,
            phoneHref: "tel:+79000000001",
        });
        expect(storeSocials('{"vk.com":"https://vk.com/fixture","t.me":"file:///test"}')).toEqual([
            { href: "https://vk.com/fixture", icon: "social-vk", label: "ВКонтакте" },
        ]);
    });
});
