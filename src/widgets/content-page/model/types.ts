/** Блок текстовой страницы: абзац, маркированный или нумерованный список. */
export type ContentBlock =
    | { type: "paragraph"; text: string }
    | { type: "list"; items: readonly string[] }
    | { type: "ordered-list"; items: readonly string[] };

/** Раздел текстовой страницы с заголовком второго уровня. */
export type ContentSection = {
    title: string;
    blocks: readonly ContentBlock[];
};
