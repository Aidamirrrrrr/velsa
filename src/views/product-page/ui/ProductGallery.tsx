"use client";

import Image from "next/image";
import { useState } from "react";

import styles from "./ProductGallery.module.css";

type ProductGalleryImage = {
    src: string;
    alt: string;
};

type ProductGalleryProps = {
    images: ProductGalleryImage[];
};

/** Галерея изображений товара с доступными клавиатуре миниатюрами. */
export function ProductGallery({ images }: ProductGalleryProps) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const selectedImage = images[selectedIndex] ?? images[0];

    if (!selectedImage) {
        return null;
    }

    return (
        <div className={styles["gallery"]}>
            <div
                className={styles["gallery__media"]}
                role="group"
                aria-label={`Основное изображение: ${selectedImage.alt}`}
            >
                <Image
                    src={selectedImage.src}
                    alt={selectedImage.alt}
                    fill
                    loading={selectedIndex === 0 ? "eager" : "lazy"}
                    fetchPriority={selectedIndex === 0 ? "high" : "auto"}
                    sizes="(max-width: 1023px) 100vw, 60vw"
                    className={styles["gallery__image"]}
                />
            </div>

            {images.length > 1 && (
                <div
                    className={styles["gallery__thumbnails"]}
                    role="group"
                    aria-label="Выбор изображения"
                >
                    {images.map((image, index) => (
                        <button
                            key={`${image.src}-${index}`}
                            type="button"
                            className={styles["gallery__thumbnail"]}
                            aria-label={`Показать изображение: ${image.alt}`}
                            aria-pressed={index === selectedIndex}
                            onClick={() => setSelectedIndex(index)}
                        >
                            <Image src={image.src} alt={image.alt} fill sizes="96px" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
