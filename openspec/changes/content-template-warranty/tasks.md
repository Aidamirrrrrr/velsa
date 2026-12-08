# Tasks

## 1. Компоненты

- [x] 1.1 Виджет `content-page` на общем `Breadcrumbs`: JSON-LD `BreadcrumbList`, `h1`, разделы, абзацы и списки; адаптив по макетам.

## 2. Страница «Гарантия»

- [x] 2.1 Текст из макета `638:31879` с вычиткой, маршрут `/warranty`, метаданные, запись в реестре индексируемых страниц.

## 3. Тесты и документация

- [x] 3.1 Unit-тесты шаблона, e2e страницы; визуальная проверка на 1920 / 768 / 375.
- [x] 3.2 Описать шаблон в `docs/02-design-system.md`.

## 4. Проверка

- [x] 4.1 Выполнить `npm run verify`, `npx openspec validate content-template-warranty --strict`, перечитать diff, открыть PR и дождаться зелёного CI.

## Workflow follow-up

- Архивировать change после merge PR и перевода issue #88 в Done.
