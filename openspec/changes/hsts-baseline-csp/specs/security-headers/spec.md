## ADDED Requirements

### Requirement: HSTS для всех ответов

Приложение SHALL отдавать `Strict-Transport-Security: max-age=300` во всех ответах. Директивы `includeSubDomains` и `preload` MUST NOT включаться, пока HTTPS не настроен на проде и владелец не принял решение; после этого срок поднимается поэтапно до года.

#### Scenario: Запрос страницы

- **WHEN** клиент запрашивает любую страницу
- **THEN** ответ содержит заголовок `Strict-Transport-Security` с `max-age=300` без `includeSubDomains` и `preload`

### Requirement: Базовая CSP

Страницы SHALL отдавать Content-Security-Policy с директивами `object-src 'none'`, `base-uri 'self'` и `form-action 'self'`. На обычных страницах `frame-ancestors` SHALL быть `'self'`. Для `/login`, `/account`, `/staff`, `/checkout`, `/cart` и их вложенных путей `frame-ancestors` MUST быть `'none'`, а `X-Frame-Options` MUST быть `DENY`.

#### Scenario: Обычная страница

- **WHEN** клиент запрашивает главную страницу
- **THEN** CSP содержит `object-src 'none'` и `frame-ancestors 'self'`

#### Scenario: Защищённая страница

- **WHEN** клиент запрашивает `/login`, `/account`, `/staff`, `/checkout`, `/cart` или вложенный путь
- **THEN** CSP содержит `frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'`, а `X-Frame-Options` равен `DENY`
