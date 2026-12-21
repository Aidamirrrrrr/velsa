"use client";

import Image from "next/image";
import { useState } from "react";

import styles from "./image-gallery.module.css";

export type ImageGalleryImage = {
    src: string;
    alt: string;
};

export type ImageGalleryProps = {
    images: readonly ImageGalleryImage[];
    className?: string;
};

/** Галерея изображений с адаптивными кнопками выбора и нативной клавиатурной навигацией. */
export function ImageGallery({ images, className }: ImageGalleryProps) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const activeIndex = images[selectedIndex] ? selectedIndex : 0;
    const selectedImage = images[activeIndex];

    if (!selectedImage) {
        return null;
    }

    return (
        <div
            className={[styles["gallery"], className].filter(Boolean).join(" ")}
            data-has-controls={images.length > 1}
        >
            <div
                className={styles["gallery__media"]}
                role="group"
                aria-label={`Основное изображение: ${selectedImage.alt}`}
            >
                <Image
                    src={selectedImage.src}
                    alt={selectedImage.alt}
                    fill
                    loading={activeIndex === 0 ? "eager" : "lazy"}
                    fetchPriority={activeIndex === 0 ? "high" : "auto"}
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
                            aria-label={`Показать изображение ${index + 1} из ${images.length}: ${image.alt}`}
                            aria-pressed={index === activeIndex}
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
