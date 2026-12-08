import {
    useId,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from "react";

type FieldFrameProps = {
    id: string;
    label: string;
    description?: string;
    error?: string;
    success?: string;
    loading?: boolean;
    children: ReactNode;
};

function FieldFrame({
    id,
    label,
    description,
    error,
    success,
    loading,
    children,
}: FieldFrameProps) {
    const descriptionId = description ? `${id}-description` : undefined;
    const errorId = error ? `${id}-error` : undefined;

    return (
        <div
            className={[
                "ui-field",
                error && "ui-field--error",
                success && "ui-field--success",
                loading && "ui-field--loading",
            ]
                .filter(Boolean)
                .join(" ")}
            aria-busy={loading || undefined}
        >
            <label className="ui-field__label" htmlFor={id}>
                {label}
            </label>
            {children}
            {description && (
                <span className="ui-field__message" id={descriptionId}>
                    {description}
                </span>
            )}
            {error && (
                <span className="ui-field__message ui-field__message--error" id={errorId}>
                    {error}
                </span>
            )}
            {loading && (
                <span className="ui-field__message" role="status" aria-live="polite">
                    Загрузка
                </span>
            )}
            {success && (
                <span
                    className="ui-field__message ui-field__message--success"
                    role="status"
                    aria-live="polite"
                >
                    {success}
                </span>
            )}
        </div>
    );
}

type FieldInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
    id?: string;
    label: string;
    description?: string;
    error?: string;
    success?: string;
    loading?: boolean;
    leadingIcon?: ReactNode;
    trailingIcon?: ReactNode;
};

export function TextField({
    id: providedId,
    label,
    description,
    error,
    success,
    loading,
    leadingIcon,
    trailingIcon,
    className,
    ...props
}: FieldInputProps) {
    const generatedId = useId();
    const id = providedId ?? generatedId;
    const describedBy =
        [description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(" ") ||
        undefined;
    return (
        <FieldFrame
            id={id}
            label={label}
            description={description}
            error={error}
            success={success}
            loading={loading}
        >
            <span className={["ui-field__control", className].filter(Boolean).join(" ")}>
                {leadingIcon && <span aria-hidden="true">{leadingIcon}</span>}
                <input
                    {...props}
                    id={id}
                    className="ui-input"
                    aria-invalid={error ? true : props["aria-invalid"]}
                    aria-describedby={describedBy}
                    aria-busy={loading || undefined}
                />
                {trailingIcon && <span aria-hidden="true">{trailingIcon}</span>}
            </span>
        </FieldFrame>
    );
}

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
    id?: string;
    label: string;
    description?: string;
    error?: string;
    success?: string;
    loading?: boolean;
};

export function TextArea({
    id: providedId,
    label,
    description,
    error,
    success,
    loading,
    className,
    ...props
}: TextAreaProps) {
    const generatedId = useId();
    const id = providedId ?? generatedId;
    const describedBy =
        [description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(" ") ||
        undefined;
    return (
        <FieldFrame
            id={id}
            label={label}
            description={description}
            error={error}
            success={success}
            loading={loading}
        >
            <textarea
                {...props}
                id={id}
                className={["ui-input ui-textarea", className].filter(Boolean).join(" ")}
                aria-invalid={error ? true : props["aria-invalid"]}
                aria-describedby={describedBy}
                aria-busy={loading || undefined}
            />
        </FieldFrame>
    );
}

export type SelectOption = { value: string; label: string; disabled?: boolean };
type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id" | "children"> & {
    id?: string;
    label: string;
    description?: string;
    error?: string;
    success?: string;
    loading?: boolean;
    options: SelectOption[];
    placeholder?: string;
};

export function Select({
    id: providedId,
    label,
    description,
    error,
    success,
    loading,
    options,
    placeholder,
    className,
    ...props
}: SelectProps) {
    const generatedId = useId();
    const id = providedId ?? generatedId;
    const describedBy =
        [description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(" ") ||
        undefined;
    return (
        <FieldFrame
            id={id}
            label={label}
            description={description}
            error={error}
            success={success}
            loading={loading}
        >
            <select
                {...props}
                id={id}
                className={["ui-input ui-select", className].filter(Boolean).join(" ")}
                aria-invalid={error ? true : props["aria-invalid"]}
                aria-describedby={describedBy}
                aria-busy={loading || undefined}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FieldFrame>
    );
}
