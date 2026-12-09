import { beforeEach, describe, expect, it, vi } from "vitest";

import { getProductPage, getProductSummary } from "./product";

const { findUnique, findMany } = vi.hoisted(() => ({
    findUnique: vi.fn(),
    findMany: vi.fn(),
}));

vi.mock("@/shared/api/prisma", () => ({
    prisma: { product: { findUnique, findMany } },
}));

function variant(size: string, price: number, sortOrder = 0) {
    return { id: `${size}-${sortOrder}`, productId: "product-1", size, price, sortOrder };
}

function product(overrides: Record<string, unknown> = {}) {
    return {
        id: "product-1",
        slug: "velsa-classic",
        name: "Вельса Классик",
        description: "Матрас на независимом пружинном блоке.",
        imageUrl: null,
        imageAlt: null,
        price: 32_538,
        firmness: "Средняя",
        heightCm: 21,
        maxLoadKg: 110,
        isHit: true,
        isNew: false,
        categoryId: "category-2",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
        images: [],
        layers: [],
        documents: [],
        variants: [variant("80×200", 32_538), variant("160×200", 46_700, 1)],
        category: {
            id: "category-2",
            slug: "spring-mattresses",
            name: "Пружинные",
            parent: { id: "category-1", slug: "mattresses", name: "Матрасы" },
        },
        ...overrides,
    };
}

describe("getProductPage", () => {
    beforeEach(() => {
        findUnique.mockReset();
        findMany.mockReset();
        findMany.mockResolvedValue([]);
    });

    it("возвращает null для неизвестного товара", async () => {
        findUnique.mockResolvedValue(null);

        await expect(getProductPage("unknown")).resolves.toBeNull();
    });

    it("собирает товар, цену по размерам и крошки", async () => {
        findUnique.mockResolvedValue(product());

        const data = await getProductPage("velsa-classic");

        expect(data?.product).toMatchObject({
            id: "product-1",
            slug: "velsa-classic",
            name: "Вельса Классик",
            price: 32_538,
            priceBySize: { "80×200": 32_538, "160×200": 46_700 },
        });
        expect(data?.product.sizes).toHaveLength(2);
        expect(data?.breadcrumbs).toEqual([
            { href: "/", label: "Главная" },
            { href: "/catalog/mattresses", label: "Матрасы" },
            { href: "/catalog/spring-mattresses", label: "Пружинные" },
            { href: "/product/velsa-classic", label: "Вельса Классик" },
        ]);
    });

    it("добавляет дополнительные изображения после основного в порядке сортировки", async () => {
        findUnique.mockResolvedValue(
            product({
                imageUrl: "/images/main.jpg",
                imageAlt: "Матрас спереди",
                images: [
                    {
                        id: "image-1",
                        productId: "product-1",
                        url: "/images/side.jpg",
                        alt: "Матрас сбоку",
                        sortOrder: 1,
                    },
                    {
                        id: "image-2",
                        productId: "product-1",
                        url: "/images/layers.jpg",
                        alt: "Слои матраса",
                        sortOrder: 2,
                    },
                ],
            }),
        );

        const data = await getProductPage("velsa-classic");

        expect(data?.product.galleryImages).toEqual([
            { src: "/images/main.jpg", alt: "Матрас спереди" },
            { src: "/images/side.jpg", alt: "Матрас сбоку" },
            { src: "/images/layers.jpg", alt: "Слои матраса" },
        ]);
        expect(findUnique).toHaveBeenCalledWith(
            expect.objectContaining({
                include: expect.objectContaining({
                    images: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
                }),
            }),
        );
    });

    it("загружает слои и документы товара в порядке сортировки", async () => {
        findUnique.mockResolvedValue(
            product({
                layers: [
                    {
                        id: "layer-1",
                        productId: "product-1",
                        name: "Пена",
                        description: "Поддерживающий слой.",
                        imageUrl: "/images/layers/foam.webp",
                        imageAlt: "Слой пены",
                        sortOrder: 1,
                    },
                    {
                        id: "layer-2",
                        productId: "product-1",
                        name: "Кокосовая койра",
                        description: "Жёсткий упругий слой.",
                        imageUrl: "/images/layers/coconut.webp",
                        imageAlt: "Слой кокосовой койры",
                        sortOrder: 2,
                    },
                ],
                documents: [
                    {
                        id: "document-1",
                        productId: "product-1",
                        label: "Сертификат соответствия",
                        url: "/documents/certificate.pdf",
                        sortOrder: 1,
                    },
                ],
            }),
        );

        const data = await getProductPage("velsa-classic");

        expect(data?.product.layers.map(({ name }) => name)).toEqual(["Пена", "Кокосовая койра"]);
        expect(data?.product.documents).toEqual([
            {
                label: "Сертификат соответствия",
                url: "/documents/certificate.pdf",
            },
        ]);
        expect(findUnique).toHaveBeenCalledWith(
            expect.objectContaining({
                include: expect.objectContaining({
                    layers: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
                    documents: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
                }),
            }),
        );
    });

    it("оставляет только основное изображение, если дополнительных нет", async () => {
        findUnique.mockResolvedValue(
            product({ imageUrl: "/images/main.jpg", imageAlt: "Матрас Velsa" }),
        );

        const data = await getProductPage("velsa-classic");

        expect(data?.product.galleryImages).toEqual([
            { src: "/images/main.jpg", alt: "Матрас Velsa" },
        ]);
    });

    it("не дублирует корневую категорию в крошках", async () => {
        findUnique.mockResolvedValue(
            product({
                category: {
                    id: "category-1",
                    slug: "mattresses",
                    name: "Матрасы",
                    parent: null,
                },
            }),
        );

        const data = await getProductPage("velsa-classic");

        expect(data?.breadcrumbs).toEqual([
            { href: "/", label: "Главная" },
            { href: "/catalog/mattresses", label: "Матрасы" },
            { href: "/product/velsa-classic", label: "Вельса Классик" },
        ]);
    });

    it("исключает текущий товар и ограничивает похожие четырьмя", async () => {
        findUnique.mockResolvedValue(product());

        await getProductPage("velsa-classic");

        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { categoryId: "category-2", id: { not: "product-1" } },
                take: 4,
            }),
        );
    });

    it("добавляет цены размеров к похожим товарам", async () => {
        findUnique.mockResolvedValue(product());
        findMany.mockResolvedValue([
            {
                ...product(),
                id: "product-2",
                slug: "velsa-comfort",
                name: "Вельса Комфорт",
                variants: [variant("160×200", 38_900)],
            },
        ]);

        const data = await getProductPage("velsa-classic");

        expect(data?.similar[0]).toMatchObject({
            slug: "velsa-comfort",
            priceBySize: { "160×200": 38_900 },
        });
    });

    it("берёт цену товара, если размеров нет", async () => {
        findUnique.mockResolvedValue(product({ variants: [] }));

        const data = await getProductPage("velsa-classic");

        expect(data?.product.price).toBe(32_538);
        expect(data?.product.priceBySize).toEqual({});
    });
});

describe("getProductSummary", () => {
    beforeEach(() => {
        findUnique.mockReset();
    });

    it("возвращает краткие данные для метаданных", async () => {
        findUnique.mockResolvedValue({
            slug: "velsa-classic",
            name: "Вельса Классик",
            description: "Описание",
            imageUrl: "/images/catalog/mattress.jpg",
            imageAlt: "Матрас",
            price: 32_538,
        });

        await expect(getProductSummary("velsa-classic")).resolves.toMatchObject({
            name: "Вельса Классик",
            price: 32_538,
        });
    });
});
