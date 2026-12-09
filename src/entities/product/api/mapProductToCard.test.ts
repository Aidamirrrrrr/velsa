import { describe, expect, it } from "vitest";

import { mapProductToCard } from "./mapProductToCard";

describe("mapProductToCard", () => {
    it("преобразует товар, метки, характеристики и варианты для карточки", () => {
        const product = {
            id: "product-1",
            slug: "comfort-mattress",
            name: "Матрас Комфорт",
            description: "Средняя жёсткость",
            imageUrl: "/images/comfort.jpg",
            imageAlt: "Матрас Комфорт на кровати",
            firmness: "Средняя",
            heightCm: 22,
            maxLoadKg: 130,
            isHit: true,
            isNew: true,
            stock: 5,
            preorder: false,
            variants: [
                { size: "160x200", price: 42000, sortOrder: 2 },
                { size: "140x200", price: 38000, sortOrder: 1 },
            ],
        } satisfies Parameters<typeof mapProductToCard>[0];

        expect(mapProductToCard(product)).toEqual({
            id: "product-1",
            href: "/product/comfort-mattress",
            name: "Матрас Комфорт",
            description: "Средняя жёсткость",
            image: { src: "/images/comfort.jpg", alt: "Матрас Комфорт на кровати" },
            badges: [
                { label: "Хит", type: "hit" },
                { label: "Новинка", type: "new" },
            ],
            availability: "in_stock",
            characteristics: [
                { icon: "other-rigidity-2", label: "Жёсткость", value: "Средняя" },
                { icon: "arrow-up-down-3", label: "Высота", value: "22 см" },
                { icon: "other-kg-2", label: "Максимальная нагрузка", value: "130 кг" },
            ],
            sizes: [
                { value: "140x200", label: "140x200", price: 38000 },
                { value: "160x200", label: "160x200", price: 42000 },
            ],
        });
    });

    it("использует изображение по умолчанию и не добавляет отсутствующие метки", () => {
        const product = {
            id: "product-2",
            slug: "simple-mattress",
            name: "Матрас",
            description: null,
            imageUrl: null,
            imageAlt: null,
            firmness: null,
            heightCm: null,
            maxLoadKg: null,
            isHit: false,
            isNew: false,
            stock: 10,
            preorder: false,
            variants: [],
        } satisfies Parameters<typeof mapProductToCard>[0];

        expect(mapProductToCard(product)).toMatchObject({
            href: "/product/simple-mattress",
            image: { src: "/images/catalog/mattress.jpg", alt: "Матрас" },
            badges: undefined,
            availability: "in_stock",
            characteristics: [],
            sizes: [],
        });
    });
});
