import { ProductDiscovery } from "@/widgets/product-discovery";

import type { SimilarProduct } from "../api/product";
import styles from "./ProductPage.module.css";

type SimilarProductsProps = {
    products: SimilarProduct[];
};

export function SimilarProducts({ products }: SimilarProductsProps) {
    return (
        <ProductDiscovery
            products={products}
            rowTitle="Похожие товары"
            className={styles.similar}
        />
    );
}
