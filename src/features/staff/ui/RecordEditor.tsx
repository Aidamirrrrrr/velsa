"use client";
import { useHydrated } from "@/shared/lib/useHydrated";
import { startTransition, useActionState, type FormEvent } from "react";
import { Button, Checkbox, Notice, Select, TextArea, TextField } from "@/shared/ui";
import { saveStaffRecord } from "../api/actions";
import type { EditableProduct } from "../api/management";
import styles from "./Staff.module.css";

type Props = { tag: string; requestId: string } & (
    | { kind: "note"; id: number }
    | {
          kind: "product";
          product?: EditableProduct;
          categories: Array<{ id: string; name: string }>;
      }
);

const errors = {
    denied: "Нет доступа. Войдите заново.",
    invalid: "Проверьте заполнение полей. Размеры должны быть разными, а цены положительными.",
    duplicate: "Такой адрес товара уже используется. Выберите другой.",
    stale: "Запись уже изменилась. Сверьте актуальные данные перед повторным сохранением.",
    unavailable: "Не удалось сохранить. Проверьте соединение и повторите попытку.",
};

function ProductFields({ product, categories }: Extract<Props, { kind: "product" }>) {
    return (
        <>
            <input type="hidden" name="op" value={product ? "edit" : "create"} />
            {product && (
                <>
                    <input type="hidden" name="id" value={product.id} />
                    <input type="hidden" name="revision" value={product.revision} />
                </>
            )}
            <TextField
                name="name"
                label="Название товара"
                maxLength={120}
                required
                defaultValue={product?.name}
            />
            <TextField
                name="slug"
                label="Адрес товара"
                maxLength={64}
                required
                readOnly={!!product}
                defaultValue={product?.slug}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                description={
                    product
                        ? "Постоянный адрес, без изменения."
                        : "Латинские строчные буквы, цифры и дефисы."
                }
            />
            <Select
                required
                name="categoryId"
                label="Категория"
                placeholder="Выберите категорию"
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                defaultValue={product?.categoryId ?? ""}
            />
            <TextArea
                name="description"
                rows={3}
                label="Описание"
                maxLength={2000}
                defaultValue={product?.description ?? ""}
            />
            <TextField
                name="firmness"
                label="Жёсткость"
                maxLength={80}
                defaultValue={product?.firmness ?? ""}
            />
            <div className={styles.staff__attributes}>
                <TextField
                    name="heightCm"
                    label="Высота, см"
                    type="number"
                    min={1}
                    max={2147483647}
                    defaultValue={product?.heightCm ?? ""}
                />
                <TextField
                    name="maxLoadKg"
                    label="Нагрузка, кг"
                    type="number"
                    min={1}
                    max={2147483647}
                    defaultValue={product?.maxLoadKg ?? ""}
                />
            </div>
            <TextField
                name="stock"
                label="Общий остаток, шт."
                type="number"
                min={0}
                max={2147483647}
                defaultValue={product?.stock}
                required
            />
            <Checkbox
                name="preorder"
                label="Разрешить предзаказ"
                defaultChecked={product?.preorder}
            />
            <TextArea
                name="variants"
                rows={6}
                label="Размеры и цены в рублях"
                required
                maxLength={1500}
                defaultValue={product?.variants.map((v) => v.size + ": " + v.price).join("\n")}
                description="До 30 строк, например 80×190: 17500. Отсутствующие в списке размеры будут сняты с продажи."
            />
            <Checkbox
                name="confirm"
                required
                label="Данные проверены. Изменения сразу появятся в магазине."
            />
        </>
    );
}

export function RecordEditor(props: Props) {
    const ready = useHydrated();
    const [state, save, pending] = useActionState(saveStaffRecord, "idle");
    const isNote = props.kind === "note";
    const label = isNote
        ? "Добавить заметку"
        : props.product
          ? "Сохранить товар"
          : "Опубликовать товар";
    function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!ready || pending) return;
        // Не сбрасываем введённый текст и размерный ряд при ошибке валидации.
        const form = new FormData(e.currentTarget);
        startTransition(() => save(form));
    }
    return (
        <form
            className={styles.staff__editor}
            action={save}
            onSubmit={submit}
            aria-busy={pending}
            aria-label={label}
        >
            <input type="hidden" name="sessionTag" value={props.tag} />
            <input type="hidden" name="requestId" value={props.requestId} />
            <fieldset
                key={isNote || !props.product ? props.requestId : props.product.revision}
                disabled={!ready || pending}
            >
                {isNote ? (
                    <>
                        <input type="hidden" name="op" value="note" />
                        <input type="hidden" name="id" value={props.id} />
                        <TextArea
                            name="content"
                            rows={3}
                            label="Внутренняя заметка"
                            description="До 500 знаков. Не указывайте контакты, пароли и платёжные данные."
                            required
                            maxLength={500}
                        />
                    </>
                ) : (
                    <ProductFields {...props} />
                )}
                <Button type="submit" disabled={!ready || pending}>
                    {pending ? "Сохраняем…" : label}
                </Button>
            </fieldset>
            {!pending && state === "saved" && (
                <Notice variant="success">{isNote ? "Заметка сохранена" : "Товар сохранён"}</Notice>
            )}
            {!pending && state !== "idle" && state !== "saved" && (
                <Notice variant="error">
                    {isNote && state === "invalid"
                        ? "Введите текст заметки без разметки."
                        : errors[state]}
                </Notice>
            )}
        </form>
    );
}
