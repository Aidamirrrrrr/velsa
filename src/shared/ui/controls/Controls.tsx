import { useId, type InputHTMLAttributes } from "react";

type LabeledInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id"> & {
    id?: string;
    label: string;
    error?: string;
};

function LabeledInput({
    id: providedId,
    label,
    error,
    className,
    ...props
}: LabeledInputProps & { type: "checkbox" | "radio" }) {
    const generatedId = useId();
    const id = providedId ?? generatedId;
    const errorId = error ? `${id}-error` : undefined;
    return (
        <label
            className={["ui-control", error && "ui-control--error", className]
                .filter(Boolean)
                .join(" ")}
        >
            <input
                {...props}
                id={id}
                type={props.type}
                aria-invalid={error ? true : props["aria-invalid"]}
                aria-describedby={errorId}
            />
            <span>{label}</span>
            {error && (
                <span className="ui-field__message ui-field__message--error" id={errorId}>
                    {error}
                </span>
            )}
        </label>
    );
}

export function Checkbox(props: LabeledInputProps) {
    return <LabeledInput {...props} type="checkbox" />;
}

export function Radio(props: LabeledInputProps) {
    return <LabeledInput {...props} type="radio" />;
}

export function Toggle({ id: providedId, label, className, ...props }: LabeledInputProps) {
    const generatedId = useId();
    const id = providedId ?? generatedId;
    return (
        <label className={["ui-control ui-toggle", className].filter(Boolean).join(" ")}>
            <input {...props} id={id} type="checkbox" role="switch" />
            <span className="ui-toggle__track" aria-hidden="true">
                <span />
            </span>
            <span>{label}</span>
        </label>
    );
}
