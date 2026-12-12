import {
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ReactElement,
    type MouseEvent,
} from "react";

import { Button, Icon } from "@/shared/ui";

import styles from "./ProductDiscovery.module.css";

type ProductRowProps = {
    title: string;
    children: ReactElement[];
    className?: string;
};

/** Границы определяются реальным переполнением строки, а не числом моделей. */
export function ProductRow({ title, children, className }: ProductRowProps) {
    const id = useId();
    const row = useRef<HTMLUListElement>(null);
    const keyboardTrigger = useRef<HTMLButtonElement | null>(null);
    const [back, setBack] = useState(false);
    const [forward, setForward] = useState(false);

    useEffect(() => {
        const list = row.current;
        if (!list) return;
        const measure = () => {
            setBack(list.scrollLeft > 1);
            setForward(list.scrollLeft + list.clientWidth < list.scrollWidth - 1);
        };

        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
        observer?.observe(list);
        list.addEventListener("scroll", measure, { passive: true });
        measure();

        return () => {
            observer?.disconnect();
            list.removeEventListener("scroll", measure);
        };
    }, [children.length]);

    useLayoutEffect(() => {
        const trigger = keyboardTrigger.current;
        if (!trigger?.disabled) return;
        keyboardTrigger.current = null;
        // При достижении края браузер снимает фокус с disabled-кнопки.
        // Не перехватываем его, если пользователь уже перешёл к другому элементу.
        if (document.activeElement === document.body || document.activeElement === trigger) {
            trigger.parentElement
                ?.querySelector<HTMLButtonElement>("button:enabled")
                ?.focus({ preventScroll: true });
        }
    }, [back, forward]);

    function scroll(event: MouseEvent<HTMLButtonElement>, direction: -1 | 1) {
        keyboardTrigger.current = event.detail === 0 ? event.currentTarget : null;
        const list = row.current;
        if (list) list.scrollBy({ left: direction * list.clientWidth });
    }

    return (
        <section
            className={[styles.discovery, className].filter(Boolean).join(" ")}
            aria-labelledby={id}
        >
            <div className={styles["discovery__header"]}>
                <h2 className={styles["discovery__title"]} id={id}>
                    {title}
                </h2>
                <div className={styles["discovery__controls"]}>
                    <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        className={styles["discovery__arrow"]}
                        aria-label={`Прокрутить «${title}» назад`}
                        aria-controls={`${id}-list`}
                        disabled={!back}
                        onClick={(event) => scroll(event, -1)}
                    >
                        <Icon name="arrow-left" size={24} className={styles["discovery__icon"]} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        className={styles["discovery__arrow"]}
                        aria-label={`Прокрутить «${title}» вперёд`}
                        aria-controls={`${id}-list`}
                        disabled={!forward}
                        onClick={(event) => scroll(event, 1)}
                    >
                        <Icon name="arrow-right" size={24} className={styles["discovery__icon"]} />
                    </Button>
                </div>
            </div>
            <ul
                className={`${styles["discovery__list"]} ${styles["discovery__list--row"]}`}
                id={`${id}-list`}
                ref={row}
                role="list"
                aria-label={title}
            >
                {children}
            </ul>
        </section>
    );
}
