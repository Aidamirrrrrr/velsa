/**
 * Сериализует структурированные данные в `<script type="application/ld+json">`.
 * Символ `<` экранируется, чтобы JSON нельзя было закрыть тегом из данных.
 */
export function JsonLd({ data }: { data: unknown }) {
    const json = JSON.stringify(data).replace(/</g, "\\u003c");
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
