import { CategoryTiles } from "@/entities/product";

export function HomeCategories() {
    return (
        <section aria-labelledby="home-categories-title">
            <h2 id="home-categories-title" className="u-visually-hidden">
                Категории товаров
            </h2>
            <CategoryTiles />
        </section>
    );
}
