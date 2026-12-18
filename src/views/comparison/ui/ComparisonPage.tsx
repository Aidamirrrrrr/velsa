"use client";
import Image from "next/image";
import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";
import { PRODUCT_AVAILABILITY_LABELS } from "@/entities/product";
import { useComparison, replaceSelection, comparisonPrice } from "@/features/compare";
import { Breadcrumbs, Button, Icon, Link, Notice, Select } from "@/shared/ui";
import { formatPrice } from "@/shared/lib/format";
import { loadComparison } from "../api/load";
import styles from "./ComparisonPage.module.css";

type Model = NonNullable<Awaited<ReturnType<typeof loadComparison>>>[number];

function ComparisonTable({ ids, remove }: { ids: string[]; remove: (ids: string[]) => void }) {
    const [rows, setRows] = useState<Model[] | null>();
    const [choice, choose] = useState("");
    const [retry, refresh] = useState(0);
    useEffect(() => {
        let active = true;
        loadComparison(ids).then(
            (value) => {
                if (active) setRows(value);
            },
            () => {
                if (active) setRows(null);
            },
        );
        return () => {
            active = false;
        };
    }, [ids, retry]);
    if (rows === undefined) return <Notice variant="loading">Загружаем характеристики…</Notice>;
    if (rows === null)
        return (
            <>
                <Notice variant="error">Не удалось загрузить товары. Список сохранён.</Notice>
                <Button
                    onClick={() => {
                        setRows(undefined);
                        refresh((n) => n + 1);
                    }}
                >
                    Повторить загрузку
                </Button>
            </>
        );
    const missing = ids.filter((id) => !rows.some((p) => p.id === id));
    const sizes = Array.from(new Set(rows.flatMap((p) => p.sizes.map((v) => v.value))));
    const size =
        choice ||
        sizes.find((value) => rows.every((p) => p.sizes.some((v) => v.value === value))) ||
        sizes[0] ||
        "";
    const attributes = Array.from(
        new Set(rows.flatMap((p) => p.characteristics.map((c) => c.label))),
    );
    const details: Array<[string, (p: Model) => string]> = [
        ["Категория", (p) => p.category],
        [
            "Цена",
            (p) => {
                const price = comparisonPrice(p.sizes, size);
                return price === null ? "Нет такого размера" : formatPrice(price);
            },
        ],
        [
            "Наличие",
            (p) =>
                comparisonPrice(p.sizes, size) === null
                    ? "Нет такого размера"
                    : PRODUCT_AVAILABILITY_LABELS[p.availability],
        ],
        ...attributes.map((label): [string, (p: Model) => string] => [
            label,
            (p) => p.characteristics.find((c) => c.label === label)?.value ?? "Не указано",
        ]),
        ["Доступные размеры", (p) => p.sizes.map((v) => v.label).join(", ") || "Не указано"],
    ];
    return (
        <>
            {missing.length > 0 && (
                <div className={styles.compare__bar}>
                    <Notice>Некоторых товаров больше нет в каталоге: {missing.length}.</Notice>
                    <Button variant="secondary" onClick={() => remove(missing)}>
                        Убрать недоступные товары
                    </Button>
                </div>
            )}
            {rows.length === 1 && (
                <Notice>Добавьте ещё один товар, чтобы сопоставить характеристики.</Notice>
            )}
            {rows.length > 0 && (
                <>
                    {sizes.length > 0 && (
                        <div className={styles.compare__size}>
                            <Select
                                label="Размер для сравнения"
                                value={size}
                                onChange={(event) => choose(event.target.value)}
                                options={sizes.map((value) => ({ value, label: value }))}
                            />
                        </div>
                    )}
                    <div
                        role="region"
                        aria-label="Таблица характеристик с горизонтальной прокруткой"
                        tabIndex={0}
                        className={styles.compare__scroll}
                    >
                        <table aria-label="Сравнение выбранных товаров">
                            <thead>
                                <tr>
                                    <th scope="col">Товар</th>
                                    {rows.map((p) => (
                                        <th key={p.id} scope="col">
                                            <Image
                                                src={p.image.src}
                                                alt=""
                                                width={196}
                                                height={118}
                                            />
                                            <NextLink href={p.href}>{p.name}</NextLink>
                                            <Button
                                                variant="tertiary"
                                                size="small"
                                                aria-label={"Убрать из сравнения: " + p.name}
                                                onClick={() => remove([p.id])}
                                            >
                                                <Icon name="action-compare-fill" size={16} />
                                                Убрать
                                            </Button>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {details.map(([title, read]) => (
                                    <tr key={title}>
                                        <th scope="row">{title}</th>
                                        {rows.map((p) => (
                                            <td key={p.id}>{read(p)}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </>
    );
}

export function ComparisonPage() {
    const { ids, loaded } = useComparison();
    const heading = useRef<HTMLHeadingElement>(null);
    function remove(removed: string[]) {
        replaceSelection(ids.filter((id) => !removed.includes(id)));
        heading.current?.focus();
    }
    return (
        <div className={styles.compare}>
            <Breadcrumbs
                items={[
                    { href: "/", label: "Главная" },
                    { href: "/compare", label: "Сравнение" },
                ]}
            />
            <h1 tabIndex={-1} ref={heading}>
                Сравнение товаров
            </h1>
            {!loaded ? (
                <Notice>Загружаем список…</Notice>
            ) : !ids.length ? (
                <div className={styles.compare__empty}>
                    <Icon name="action-compare" size={32} />
                    <h2>Список сравнения пуст</h2>
                    <p>
                        Нажмите «Сравнить» на странице товара или значок сравнения на карточке.
                        Можно выбрать до четырёх моделей.
                    </p>
                    <Link href="/catalog/mattresses">Перейти в каталог</Link>
                </div>
            ) : (
                <>
                    <div className={styles.compare__bar}>
                        <p>Выбрано: {ids.length} из 4</p>
                        <Link href="/catalog/mattresses">Продолжить выбор</Link>
                        <Button variant="secondary" size="small" onClick={() => remove(ids)}>
                            Очистить сравнение
                        </Button>
                    </div>
                    <ComparisonTable key={ids.join(",")} ids={ids} remove={remove} />
                </>
            )}
        </div>
    );
}
