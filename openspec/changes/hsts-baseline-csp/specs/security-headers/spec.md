## ADDED Requirements

### Requirement: HSTS для всех ответов

Приложение SHALL отдавать `Strict-Transport-Security: max-age=300` во всех ответах. Директивы `includeSubDomains` и `preload` MUST NOT включаться, пока HTTPS не настроен на проде и владелец не принял решение; после этого срок поднимается поэтапно до года.

#### Scenario: Запрос страницы

- **WHEN** клиент запрашивает любую страницу
- **THEN** ответ содержит заголовок `Strict-Transport-Security` с `max-age=300` без `includeSubDomains` и `preload`

### Requirement: Базовая CSP

Все страницы SHALL отдавать Content-Security-Policy с директивами `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` и `frame-ancestors 'self'`. На `/login` и `/account` MUST действовать прежняя более строгая политика (`frame-ancestors 'none'; form-action 'self'; base-uri 'self'`), а `X-Frame-Options` MUST быть `DENY`.

#### Scenario: Обычная страница

- **WHEN** клиент запрашивает главную страницу
- **THEN** CSP содержит `object-src 'none'` и `frame-ancestors 'self'`

#### Scenario: Страница входа

- **WHEN** клиент запрашивает `/login`
- **THEN** CSP равна `frame-ancestors 'none'; form-action 'self'; base-uri 'self'`
