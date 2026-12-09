import "dotenv/config";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";

/**
 * Демонстрационный каталог Velsa.
 *
 * Скрипт идемпотентен: перед заполнением он очищает товары и категории,
 * поэтому его можно запускать повторно для локальной разработки и e2e-тестов.
 * Заявки на консультацию не удаляются.
 */
const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({
        url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
        timeout: 5000,
    }),
});

const IMAGE_URL = "/images/catalog/mattress.jpg";
const IMAGE_ALT = "Матрас Velsa в разрезе";
const SIDE_IMAGE_URL = "/images/home/category-mattresses.webp";

const SIZE_FACTORS: readonly [string, number, number][] = [
    ["80×190", 0.55, 1],
    ["90×200", 0.62, 2],
    ["120×200", 0.78, 3],
    ["140×200", 0.9, 4],
    ["160×200", 1, 5],
    ["180×200", 1.15, 6],
];

/** Коэффициенты для детских размеров, которых нет в основном наборе. */
const KIDS_SIZE_FACTORS: Readonly<Record<string, number>> = {
    "60×120": 0.6,
    "70×140": 0.72,
    "80×160": 0.82,
};

type ProductSeed = {
    slug: string;
    name: string;
    category: string;
    description: string;
    price: number;
    firmness: string;
    heightCm: number;
    maxLoadKg: number;
    isHit?: boolean;
    isNew?: boolean;
    /** Остаток товара; по умолчанию 10. */
    stock?: number;
    /** Товар доступен под заказ при нулевом остатке. */
    preorder?: boolean;
    sizes?: readonly string[];
    layers?: {
        name: string;
        description: string;
        imageUrl: string;
        imageAlt: string;
        sortOrder: number;
    }[];
    documents?: { label: string; url: string; sortOrder: number }[];
};

const categories: {
    slug: string;
    name: string;
    description: string;
    seoTitle: string;
    seoDescription: string;
    sortOrder: number;
    children?: {
        slug: string;
        name: string;
        description: string;
        seoTitle: string;
        seoDescription: string;
        sortOrder: number;
    }[];
}[] = [
    {
        slug: "mattresses",
        name: "Матрасы",
        description:
            "В нашем ассортименте представлены матрасы различных конструкций и моделей, созданные из надёжных материалов с выраженными ортопедическими характеристиками. Они помогают поддерживать позвоночник в правильном положении, способствуют расслаблению мышц и создают оптимальные условия для полноценного и комфортного сна.",
        seoTitle: "Матрасы от производителя — купить матрас в Velsa",
        seoDescription:
            "Пружинные и беспружинные матрасы Velsa стандартных и нестандартных размеров. Ортопедическая поддержка, собственное производство, доставка.",
        sortOrder: 0,
        children: [
            {
                slug: "spring-mattresses",
                name: "Пружинные",
                description:
                    "Матрасы на независимом пружинном блоке повторяют контуры тела и распределяют нагрузку по всей поверхности.",
                seoTitle: "Пружинные матрасы — купить в Velsa",
                seoDescription:
                    "Пружинные матрасы Velsa с независимым блоком пружин. Ортопедическая поддержка и комфорт для сна.",
                sortOrder: 1,
            },
            {
                slug: "springless-mattresses",
                name: "Беспружинные",
                description:
                    "Беспружинные матрасы из ортопедических наполнителей: кокосовой койры, латекса и пены с эффектом памяти.",
                seoTitle: "Беспружинные матрасы — купить в Velsa",
                seoDescription:
                    "Беспружинные матрасы Velsa из кокоса, латекса и мемори. Мягкая или жёсткая поддержка на выбор.",
                sortOrder: 2,
            },
            {
                slug: "orthopedic-mattresses",
                name: "Ортопедические",
                description:
                    "Ортопедические матрасы обеспечивают правильное положение позвоночника во время сна и снижают давление на мышцы.",
                seoTitle: "Ортопедические матрасы — купить в Velsa",
                seoDescription:
                    "Ортопедические матрасы Velsa для здорового сна и поддержки спины. Подбор жёсткости и размера.",
                sortOrder: 3,
            },
            {
                slug: "anatomical-mattresses",
                name: "Анатомические",
                description:
                    "Анатомические матрасы с эффектом памяти подстраиваются под тело и сохраняют комфорт на протяжении всего сна.",
                seoTitle: "Анатомические матрасы — купить в Velsa",
                seoDescription:
                    "Анатомические матрасы Velsa с эффектом памяти и независимым пружинным блоком. Комфорт и поддержка.",
                sortOrder: 4,
            },
            {
                slug: "kids-mattresses",
                name: "Детские",
                description:
                    "Детские матрасы компактных размеров с кокосовой койрой и безопасными материалами для правильной осанки.",
                seoTitle: "Детские матрасы — купить в Velsa",
                seoDescription:
                    "Детские матрасы Velsa для кроваток и небольших спальных мест. Жёсткость для правильной осанки.",
                sortOrder: 5,
            },
        ],
    },
    {
        slug: "toppers",
        name: "Топперы и матрасы",
        description:
            "Топперы Velsa продлевают срок службы матраса и делают сон мягче. Тонкий слой наполнителя подстраивается под тело и снимает напряжение.",
        seoTitle: "Топперы для матраса — купить в Velsa",
        seoDescription:
            "Топперы Velsa из мемори и кокоса. Мягкость и защита матраса, стандартные и нестандартные размеры.",
        sortOrder: 1,
    },
    {
        slug: "pillows",
        name: "Подушки",
        description:
            "Ортопедические подушки Velsa поддерживают шею и голову во сне. Скоро в каталоге появятся модели с эффектом памяти и регулируемой высотой.",
        seoTitle: "Ортопедические подушки — купить в Velsa",
        seoDescription:
            "Ортопедические подушки Velsa для здорового сна. Поддержка шеи и головы, съёмные чехлы.",
        sortOrder: 2,
    },
];

const products: ProductSeed[] = [
    // Пружинные
    {
        slug: "velsa-classic",
        name: "Вельса Классик",
        category: "spring-mattresses",
        description: "Матрас на независимом пружинном блоке с упругим слоем пены.",
        price: 32538,
        firmness: "Средняя",
        heightCm: 21,
        maxLoadKg: 110,
        isHit: true,
        stock: 12,
        layers: [
            {
                name: "Пена",
                description: "Упругий слой помогает равномерно распределять нагрузку.",
                imageUrl: "/images/catalog/mattress.jpg",
                imageAlt: "Слой упругой пены в матрасе",
                sortOrder: 1,
            },
            {
                name: "Независимый пружинный блок",
                description:
                    "Пружины поддерживают тело и реагируют на нагрузку независимо друг от друга.",
                imageUrl: "/images/home/category-mattresses.webp",
                imageAlt: "Матрас с независимым пружинным блоком",
                sortOrder: 2,
            },
        ],
        documents: [
            {
                label: "Состав матраса (демонстрационный файл)",
                url: "/documents/velsa-classic-composition.txt",
                sortOrder: 1,
            },
        ],
    },
    {
        slug: "velsa-comfort",
        name: "Вельса Комфорт",
        category: "spring-mattresses",
        description: "Мягкий пружинный матрас для комфортного сна вдвоём.",
        price: 38900,
        firmness: "Мягкая",
        heightCm: 23,
        maxLoadKg: 120,
        stock: 0,
        preorder: true,
    },
    {
        slug: "velsa-premium",
        name: "Вельса Премиум",
        category: "spring-mattresses",
        description: "Премиальный матрас с усиленным блоком пружин и кокосовой койрой.",
        price: 46700,
        firmness: "Средняя",
        heightCm: 25,
        maxLoadKg: 130,
        isNew: true,
        stock: 0,
    },
    {
        slug: "velsa-ortho-plus",
        name: "Вельса Орто Плюс",
        category: "spring-mattresses",
        description: "Жёсткий пружинный матрас с ортопедической поддержкой спины.",
        price: 42900,
        firmness: "Жёсткая",
        heightCm: 24,
        maxLoadKg: 140,
    },
    {
        slug: "velsa-night",
        name: "Вельса Ночь",
        category: "spring-mattresses",
        description: "Матрас средней жёсткости с независимым блоком пружин.",
        price: 35400,
        firmness: "Средняя",
        heightCm: 22,
        maxLoadKg: 110,
    },
    // Беспружинные
    {
        slug: "velsa-coconut",
        name: "Вельса Кокос",
        category: "springless-mattresses",
        description: "Беспружинный матрас с натуральной кокосовой койрой.",
        price: 28900,
        firmness: "Жёсткая",
        heightCm: 18,
        maxLoadKg: 100,
        isHit: true,
    },
    {
        slug: "velsa-latex",
        name: "Вельса Латекс",
        category: "springless-mattresses",
        description: "Упругий латексный матрас без пружин с дышащей поверхностью.",
        price: 41200,
        firmness: "Средняя",
        heightCm: 20,
        maxLoadKg: 120,
    },
    {
        slug: "velsa-memory",
        name: "Вельса Мемори",
        category: "springless-mattresses",
        description: "Матрас с эффектом памяти, повторяющий контуры тела.",
        price: 44600,
        firmness: "Мягкая",
        heightCm: 22,
        maxLoadKg: 110,
        isNew: true,
    },
    {
        slug: "velsa-soft",
        name: "Вельса Софт",
        category: "springless-mattresses",
        description: "Мягкий беспружинный матрас для любителей уютного сна.",
        price: 31200,
        firmness: "Мягкая",
        heightCm: 19,
        maxLoadKg: 90,
    },
    {
        slug: "velsa-balance",
        name: "Вельса Баланс",
        category: "springless-mattresses",
        description: "Матрас средней жёсткости с комбинированным наполнителем.",
        price: 33800,
        firmness: "Средняя",
        heightCm: 20,
        maxLoadKg: 105,
    },
    // Ортопедические
    {
        slug: "velsa-medium",
        name: "Вельса Медиум",
        category: "orthopedic-mattresses",
        description: "Ортопедический матрас средней жёсткости для ежедневной поддержки.",
        price: 39900,
        firmness: "Средняя",
        heightCm: 24,
        maxLoadKg: 130,
    },
    {
        slug: "velsa-hard",
        name: "Вельса Хард",
        category: "orthopedic-mattresses",
        description: "Жёсткий ортопедический матрас с усиленной поддержкой спины.",
        price: 45200,
        firmness: "Жёсткая",
        heightCm: 25,
        maxLoadKg: 150,
        isHit: true,
    },
    {
        slug: "velsa-relax",
        name: "Вельса Релакс",
        category: "orthopedic-mattresses",
        description: "Мягкий ортопедический матрас для восстановления после рабочего дня.",
        price: 37700,
        firmness: "Мягкая",
        heightCm: 23,
        maxLoadKg: 110,
    },
    {
        slug: "velsa-slim",
        name: "Вельса Слим",
        category: "orthopedic-mattresses",
        description: "Тонкий ортопедический матрас для невысоких кроватей.",
        price: 29400,
        firmness: "Средняя",
        heightCm: 16,
        maxLoadKg: 100,
    },
    {
        slug: "velsa-lux",
        name: "Вельса Люкс",
        category: "orthopedic-mattresses",
        description: "Ортопедический матрас премиум-класса с кокосом и мемори.",
        price: 52800,
        firmness: "Средняя",
        heightCm: 28,
        maxLoadKg: 150,
        isNew: true,
    },
    // Анатомические
    {
        slug: "velsa-anatomic",
        name: "Вельса Анатомик",
        category: "anatomical-mattresses",
        description: "Анатомический матрас с эффектом памяти и независимым блоком.",
        price: 48700,
        firmness: "Мягкая",
        heightCm: 26,
        maxLoadKg: 120,
    },
    {
        slug: "velsa-contour",
        name: "Вельса Контур",
        category: "anatomical-mattresses",
        description: "Матрас с объёмным рельефным чехлом и поддержкой контуров тела.",
        price: 51900,
        firmness: "Средняя",
        heightCm: 27,
        maxLoadKg: 130,
        isHit: true,
    },
    {
        slug: "velsa-ergo",
        name: "Вельса Эрго",
        category: "anatomical-mattresses",
        description: "Эргономичный матрас с зонированной поддержкой тела.",
        price: 46800,
        firmness: "Средняя",
        heightCm: 25,
        maxLoadKg: 125,
    },
    {
        slug: "velsa-wave",
        name: "Вельса Волна",
        category: "anatomical-mattresses",
        description: "Анатомический матрас с мягким эффектом памяти.",
        price: 43500,
        firmness: "Мягкая",
        heightCm: 24,
        maxLoadKg: 115,
        isNew: true,
    },
    // Детские
    {
        slug: "kids-coconut",
        name: "Вельса Детский Кокос",
        category: "kids-mattresses",
        description: "Жёсткий детский матрас с кокосовой койрой для правильной осанки.",
        price: 14900,
        firmness: "Жёсткая",
        heightCm: 12,
        maxLoadKg: 60,
        sizes: ["60×120", "70×140", "80×160"],
    },
    {
        slug: "kids-soft",
        name: "Вельса Детский Софт",
        category: "kids-mattresses",
        description: "Мягкий детский матрас с безопасным гипоаллергенным наполнителем.",
        price: 12900,
        firmness: "Мягкая",
        heightCm: 10,
        maxLoadKg: 50,
        sizes: ["60×120", "70×140", "80×160"],
    },
    {
        slug: "kids-ortho",
        name: "Вельса Детский Орто",
        category: "kids-mattresses",
        description: "Ортопедический детский матрас средней жёсткости для кроватки.",
        price: 16900,
        firmness: "Средняя",
        heightCm: 13,
        maxLoadKg: 70,
        sizes: ["60×120", "70×140", "80×160"],
        isHit: true,
    },
    // Топперы
    {
        slug: "topper-classic",
        name: "Топпер Вельса Классик",
        category: "toppers",
        description: "Тонкий топпер с упругим наполнителем для мягкости матраса.",
        price: 8900,
        firmness: "Средняя",
        heightCm: 5,
        maxLoadKg: 100,
    },
    {
        slug: "topper-memory",
        name: "Топпер Вельса Мемори",
        category: "toppers",
        description: "Топпер с эффектом памяти для мягкой адаптации к телу.",
        price: 12400,
        firmness: "Мягкая",
        heightCm: 6,
        maxLoadKg: 110,
    },
    {
        slug: "topper-coconut",
        name: "Топпер Вельса Кокос",
        category: "toppers",
        description: "Жёсткий топпер с кокосовой койрой для дополнительной поддержки.",
        price: 9900,
        firmness: "Жёсткая",
        heightCm: 4,
        maxLoadKg: 100,
    },
    {
        slug: "topper-soft",
        name: "Топпер Вельса Софт",
        category: "toppers",
        description: "Мягкий топпер, который делает поверхность матраса уютнее.",
        price: 7400,
        firmness: "Мягкая",
        heightCm: 4,
        maxLoadKg: 90,
    },
];

/** Округляет цену до десятков рублей. */
function roundPrice(value: number): number {
    return Math.round(value / 10) * 10;
}

/** Собирает варианты размера и цены из базовой цены за 160×200. */
function buildVariants(product: ProductSeed) {
    const sizes = product.sizes ?? SIZE_FACTORS.map(([size]) => size);
    return sizes.map((size, index) => {
        const factor =
            KIDS_SIZE_FACTORS[size] ?? SIZE_FACTORS.find(([value]) => value === size)?.[1] ?? 1;
        return {
            size,
            price: roundPrice(product.price * factor),
            sortOrder: index + 1,
        };
    });
}

async function main() {
    await prisma.callbackRequest.deleteMany();
    await prisma.productVariant.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();

    const categoryIds = new Map<string, string>();

    for (const category of categories) {
        const parent = await prisma.category.create({
            data: {
                slug: category.slug,
                name: category.name,
                description: category.description,
                seoTitle: category.seoTitle,
                seoDescription: category.seoDescription,
                sortOrder: category.sortOrder,
            },
        });
        categoryIds.set(category.slug, parent.id);

        for (const child of category.children ?? []) {
            const created = await prisma.category.create({
                data: {
                    slug: child.slug,
                    name: child.name,
                    description: child.description,
                    seoTitle: child.seoTitle,
                    seoDescription: child.seoDescription,
                    sortOrder: child.sortOrder,
                    parentId: parent.id,
                },
            });
            categoryIds.set(child.slug, created.id);
        }
    }

    for (const product of products) {
        const categoryId = categoryIds.get(product.category);
        if (!categoryId) {
            throw new Error(`Не найдена категория ${product.category} для товара ${product.slug}`);
        }

        const variants = buildVariants(product);
        const minPrice = Math.min(...variants.map((variant) => variant.price));

        await prisma.product.create({
            data: {
                slug: product.slug,
                name: product.name,
                description: product.description,
                imageUrl: IMAGE_URL,
                imageAlt: IMAGE_ALT,
                price: minPrice,
                firmness: product.firmness,
                heightCm: product.heightCm,
                maxLoadKg: product.maxLoadKg,
                isHit: product.isHit ?? false,
                isNew: product.isNew ?? false,
                stock: product.stock ?? 10,
                preorder: product.preorder ?? false,
                categoryId,
                variants: { create: variants },
                layers: { create: product.layers ?? [] },
                documents: { create: product.documents ?? [] },
                images: {
                    create: [
                        {
                            url: SIDE_IMAGE_URL,
                            alt: `${product.name}: вид сбоку`,
                            sortOrder: 1,
                        },
                    ],
                },
            },
        });
    }

    const [categoryCount, productCount] = await Promise.all([
        prisma.category.count(),
        prisma.product.count(),
    ]);
    console.log(`Каталог заполнен: ${categoryCount} категорий, ${productCount} товаров.`);
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
