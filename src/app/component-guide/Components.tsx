"use client";
import { useRef, useState } from "react";
import NextLink from "next/link";
import {
    Accordion,
    Button,
    Checkbox,
    ImageGallery,
    Modal,
    Notice,
    PhoneField,
    Select,
    Tabs,
    Tag,
    TextArea,
    TextField,
    Toggle,
} from "@/shared/ui";
import styles from "./Components.module.css";

const galleryImages = [
    { src: "/images/catalog/mattress.jpg", alt: "Матрас в разрезе" },
    { src: "/images/home/category-mattresses.webp", alt: "Матрас спереди" },
] as const;

export function Components() {
    const [open, setOpen] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [tagPressed, setTagPressed] = useState(true);
    const [tagVisible, setTagVisible] = useState(true);
    const tagHeading = useRef<HTMLHeadingElement>(null);

    function showTag(visible: boolean) {
        setTagVisible(visible);
        tagHeading.current?.focus();
    }
    return (
        <section className={styles.guide} aria-label="Примеры компонентов">
            <p>
                Поля не отправляются. Используйте Tab для перехода, стрелки для выбора вкладки и
                Escape для закрытия диалога.
            </p>
            <Tabs
                aria-label="Библиотека интерфейса"
                items={[
                    {
                        value: "forms",
                        label: "Формы",
                        content: (
                            <div className={styles.guide__grid}>
                                <TextField
                                    label="Имя"
                                    placeholder="Как к вам обращаться?"
                                    autoComplete="off"
                                />
                                <PhoneField
                                    label="Телефон"
                                    description="Полный номер форматируется после выхода из поля."
                                />
                                <Select
                                    label="Размер"
                                    placeholder="Выберите размер"
                                    options={[
                                        { label: "80×190", value: "80×190" },
                                        { label: "160×200", value: "160×200" },
                                    ]}
                                />
                                <TextField label="Недоступное поле" disabled />
                                <TextField label="Ошибка" error="Проверьте значение" />
                                <TextField label="Подтверждение" success="Изменения сохранены" />
                                <TextArea label="Комментарий" rows={3} />
                                <div className={styles.guide__controls}>
                                    <Checkbox label="Выбрать позицию" />
                                    <Toggle label="В наличии" />
                                </div>
                            </div>
                        ),
                    },
                    {
                        value: "states",
                        label: "Состояния",
                        content: (
                            <div className={styles.guide__grid}>
                                <Notice variant="loading">Загружаем данные…</Notice>
                                <Notice variant="error">
                                    Не удалось загрузить список. Повторите попытку.
                                </Notice>
                                <Notice>Здесь появятся выбранные товары.</Notice>
                                <Button disabled>Недоступно</Button>
                                <Button onClick={() => setOpen(true)}>Открыть диалог</Button>
                                {confirmed && (
                                    <Notice variant="success">Действие подтверждено</Notice>
                                )}
                            </div>
                        ),
                    },
                    {
                        value: "compositions",
                        label: "Композиции",
                        content: (
                            <p className={styles.guide__examples}>
                                <a href="#component-guide-accordion">
                                    Посмотреть примеры составных компонентов
                                </a>
                            </p>
                        ),
                    },
                ]}
            />
            <section className={styles.guide__examples} aria-labelledby="component-guide-accordion">
                <h2 id="component-guide-accordion">Аккордеон</h2>
                <Accordion
                    exclusiveName="component-guide-compositions"
                    items={[
                        {
                            id: "product",
                            title: "Каталог и карточка",
                            content: (
                                <p>
                                    Размеры, теги и доступность:{" "}
                                    <NextLink href="/catalog/mattresses">каталог</NextLink>.
                                    Галерея, характеристики и раскрывающиеся блоки:{" "}
                                    <NextLink href="/product/velsa-classic">
                                        страница товара
                                    </NextLink>
                                    .
                                </p>
                            ),
                        },
                        {
                            id: "cart",
                            title: "Карусель и корзина",
                            content: (
                                <p>
                                    Один виджет работает в{" "}
                                    <NextLink href="/">подборках главной</NextLink> и в{" "}
                                    <NextLink href="/cart">рекомендациях корзины</NextLink>.
                                    Проверяйте доступность стрелок в начале и конце списка.
                                </p>
                            ),
                        },
                        {
                            id: "checkout",
                            title: "Оформление и обращения",
                            content: (
                                <p>
                                    Состояния отправки:{" "}
                                    <NextLink href="/checkout">оформление</NextLink> и{" "}
                                    <NextLink href="/partners">сотрудничество</NextLink>.
                                    Используйте только тестовую среду и вымышленные данные.
                                </p>
                            ),
                        },
                    ]}
                />
            </section>
            <section aria-labelledby="component-guide-tags">
                <h2 id="component-guide-tags" tabIndex={-1} ref={tagHeading}>
                    Теги
                </h2>
                <div className={styles.guide__controls + " " + styles.guide__tags}>
                    <Tag>Обычная метка</Tag>
                    <Tag
                        pressed={tagPressed}
                        onPress={() => setTagPressed((previous) => !previous)}
                    >
                        Переключаемая метка
                    </Tag>
                    <Tag href="/catalog/mattresses">Открыть каталог</Tag>
                    <Tag disabled pressed={false} size="small">
                        Недоступная метка
                    </Tag>
                    {tagVisible ? (
                        <Tag onRemove={() => showTag(false)}>Удаляемая метка</Tag>
                    ) : (
                        <Button variant="tertiary" size="small" onClick={() => showTag(true)}>
                            Вернуть метку
                        </Button>
                    )}
                </div>
            </section>
            <section aria-labelledby="component-guide-gallery">
                <h2 id="component-guide-gallery">Галерея изображений</h2>
                <ImageGallery images={galleryImages} />
            </section>
            <Modal open={open} title="Подтвердить действие?" onClose={() => setOpen(false)}>
                <div className={styles.guide__controls}>
                    <Button
                        onClick={() => {
                            setOpen(false);
                            setConfirmed(true);
                        }}
                    >
                        Подтвердить
                    </Button>
                    <Button variant="tertiary" onClick={() => setOpen(false)}>
                        Отмена
                    </Button>
                </div>
            </Modal>
        </section>
    );
}
