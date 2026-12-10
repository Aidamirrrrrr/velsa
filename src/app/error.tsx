"use client";

import { ErrorFallback } from "./ErrorFallback";

type ErrorPageProps = {
    error: Error & { digest?: string };
    retry: () => void;
};

export default function ErrorPage({ retry }: ErrorPageProps) {
    return (
        <>
            <meta name="robots" content="noindex, nofollow" />
            <ErrorFallback retry={retry} />
        </>
    );
}
