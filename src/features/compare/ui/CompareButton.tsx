"use client";

import { useEffect, useState } from "react";
import { Button, Icon } from "@/shared/ui";
import { toggleComparison, useComparison } from "../model/store";
import styles from "./Comparison.module.css";

export function CompareButton({
    productId,
    compact = false,
}: {
    productId: string;
    compact?: boolean;
}) {
    const { ids, loaded } = useComparison();
    const active = ids.includes(productId);
    const title = active ? "Убрать из сравнения" : "Добавить в сравнение";
    return (
        <Button
            variant="secondary"
            size="small"
            iconOnly={compact}
            aria-pressed={active}
            disabled={!loaded}
            className={compact ? styles.compare__compact : styles.compare__action}
            aria-label={title}
            title={title}
            onClick={() => toggleComparison(productId)}
        >
            <Icon
                name={active ? "action-compare-fill" : "action-compare"}
                size={compact ? 16 : 24}
            />
            {!compact && (active ? "В сравнении" : "Сравнить")}
        </Button>
    );
}

export function ComparisonNotice() {
    const state = useComparison();
    const { message } = state;
    const [hidden, hide] = useState<typeof state | null>(null);
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => hide(state), 5000);
        return () => clearTimeout(timer);
    }, [state, message]);
    if (!message || hidden === state) return null;
    return (
        <div id="comparison-feedback" role="status" className={styles.compare__notice}>
            <span>{message}</span>
        </div>
    );
}
