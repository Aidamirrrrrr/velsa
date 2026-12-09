import Image from "next/image";

import type { ProductPageData } from "../api/product";
import styles from "./ProductMaterials.module.css";

type ProductMaterialsProps = {
    layers: ProductPageData["product"]["layers"];
    documents: ProductPageData["product"]["documents"];
};

/** Слои матраса и документы, связанные с товаром. */
export function ProductMaterials({ layers, documents }: ProductMaterialsProps) {
    if (layers.length === 0 && documents.length === 0) {
        return null;
    }

    return (
        <div className={styles["materials"]}>
            {layers.length > 0 && (
                <section className={styles["materials__section"]} aria-labelledby="product-layers">
                    <h2 className={styles["materials__title"]} id="product-layers">
                        Слои матраса
                    </h2>
                    <ul className={styles["materials__layers"]}>
                        {layers.map((layer) => (
                            <li className={styles["materials__layer"]} key={layer.id}>
                                <div className={styles["materials__image"]}>
                                    <Image
                                        src={layer.imageUrl}
                                        alt={layer.imageAlt}
                                        fill
                                        sizes="(max-width: 767px) 100vw, 360px"
                                        className={styles["materials__image-content"]}
                                    />
                                </div>
                                <div className={styles["materials__copy"]}>
                                    <h3 className={styles["materials__layer-title"]}>
                                        {layer.name}
                                    </h3>
                                    <p className={styles["materials__description"]}>
                                        {layer.description}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {documents.length > 0 && (
                <section
                    className={styles["materials__section"]}
                    aria-labelledby="product-documents"
                >
                    <h2 className={styles["materials__title"]} id="product-documents">
                        Файлы и документы
                    </h2>
                    <ul className={styles["materials__documents"]}>
                        {documents.map((document) => (
                            <li key={`${document.url}-${document.label}`}>
                                <a
                                    className={styles["materials__document-link"]}
                                    href={document.url}
                                >
                                    {document.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
