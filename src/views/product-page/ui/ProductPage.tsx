import { contacts, socialLinks } from "@/shared/config";
import { Breadcrumbs, Icon, ImageGallery } from "@/shared/ui";

import type { ProductPageData } from "../api/product";
import { buildProductJsonLd } from "../lib/jsonLd";
import { JsonLd } from "./JsonLd";
import { ProductMaterials } from "./ProductMaterials";
import { ProductConsultation } from "./ProductConsultation";
import { ProductDetails } from "./ProductDetails";
import { ProductPurchase } from "./ProductPurchase";
import { SimilarProducts } from "./SimilarProducts";
import styles from "./ProductPage.module.css";

type ProductPageProps = {
    data: ProductPageData;
};

const productSocialLinks = socialLinks.filter((link) =>
    ["social-tg", "social-whatsapp", "social-max"].includes(link.icon),
);

/** Карточка помощи с одним видимым размещением на каждом размере экрана. */
function ProductHelp({ placement }: { placement: "purchase" | "after-details" }) {
    return (
        <aside
            aria-label="Контакты для консультации по матрасу"
            className={`${styles["product__help"]} ${styles[`product__help--${placement}`]}`}
        >
            <h2 className={styles["product__help-title"]}>Нужна помощь в выборе матраса?</h2>
            <p className={styles["product__help-text"]}>
                Свяжитесь с нами удобным способом: специалист ответит на вопросы и поможет подобрать
                матрас под ваш запрос.
            </p>
            <div className={styles["product__help-actions"]}>
                <a
                    className={styles["product__help-link"]}
                    href={contacts.phoneHref}
                    aria-label={contacts.hasPhone ? "Позвонить: " + contacts.phone : contacts.phone}
                >
                    <Icon name={contacts.hasPhone ? "action-phone" : "other-mail"} size={24} />
                </a>
                {productSocialLinks.map((link) => (
                    <a
                        className={styles["product__help-link"]}
                        href={link.href}
                        aria-label={link.label}
                        key={link.label}
                    >
                        <Icon name={link.icon} size={24} />
                    </a>
                ))}
            </div>
        </aside>
    );
}

/**
 * Страница товара: галерея, блок покупки, характеристики, консультация
 * и похожие товары. Заголовок, цена и описание рендерятся на сервере.
 */
export function ProductPage({ data }: ProductPageProps) {
    const { product, breadcrumbs, similar } = data;

    return (
        <div className={styles["product"]}>
            <div className={styles["product__container"]}>
                <Breadcrumbs className={styles["product__breadcrumbs"]} items={breadcrumbs} />

                <div className={styles["product__top"]}>
                    <ImageGallery
                        images={product.galleryImages}
                        className={
                            product.galleryImages.length > 1
                                ? styles["product__gallery"]
                                : undefined
                        }
                    />

                    <div className={styles["product__panel"]}>
                        <div className={styles["product__heading"]}>
                            <h1 className={styles["product__title"]}>{product.name}</h1>
                            {product.description && (
                                <p className={styles["product__description"]}>
                                    {product.description}
                                </p>
                            )}
                        </div>

                        <ProductPurchase
                            productId={product.id}
                            slug={product.slug}
                            name={product.name}
                            price={product.price}
                            image={product.image}
                            sizes={product.sizes}
                            availability={product.availability}
                            maxQuantity={product.maxQuantity}
                        />

                        <ProductHelp placement="purchase" />
                    </div>
                </div>

                <div className={styles["product__content"]}>
                    <ProductDetails
                        characteristics={product.characteristics.map(({ label, value }) => ({
                            label,
                            value,
                        }))}
                        description={product.description}
                    />
                    <ProductMaterials layers={product.layers} documents={product.documents} />

                    <p className={styles["product__disclaimer"]}>
                        Чтобы заказать товар, оформите заявку на сайте или свяжитесь с нашим
                        специалистом{" "}
                        {contacts.hasPhone
                            ? "по телефону " + contacts.phone
                            : contacts.hasEmail
                              ? "по почте " + contacts.email
                              : "через раздел контактов"}
                        . Оформляя покупку в интернет-магазине Velsa, вы получаете качественную
                        продукцию с гарантией производителя.
                    </p>

                    <ProductHelp placement="after-details" />
                    <ProductConsultation />
                    <SimilarProducts products={similar} />
                </div>
            </div>

            <JsonLd data={buildProductJsonLd(data)} />
        </div>
    );
}
