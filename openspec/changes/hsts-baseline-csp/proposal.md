## Why

Подзадача #232 эпика #34. AGENTS.md требует безопасные заголовки ответа. Сейчас есть `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, но нет `Strict-Transport-Security` и общей Content-Security-Policy: CSP стоит только на `/login` и `/account`.

## What Changes

- Заголовок `Strict-Transport-Security: max-age=300` для всех ответов (поэтапное включение до настройки HTTPS, #35).
- Базовая CSP без `script-src` и `style-src`: `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`.
- Определения заголовков выносятся в `src/shared/config/securityHeaders.ts` и подключаются в `next.config.ts`; строгие заголовки `/login` и `/account` сохраняются.

## Impact

- Затронуты `next.config.ts`, `src/shared/config`, `docs/decisions/`.
- Вне scope: CSP с nonce и `script-src` (требует динамического рендеринга страниц), `preload` для HSTS.
