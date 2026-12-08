# Tasks

## 1. Конфигурация

- [x] 1.1 Добавить `resolveSiteUrl` и `SITE_URL` (`NEXT_PUBLIC_SITE_URL`) в `src/shared/config/siteUrl.ts`, реестр `INDEXABLE_PAGES`, `metadataBase` в лейауте, canonical главной и переменную в `.env.example`.

## 2. Файлы для краулеров

- [x] 2.1 Генераторы `buildRobots`, `buildSitemap`, `buildLlmsTxt` в `src/shared/lib/seo`; маршруты `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`.

## 3. Тесты

- [x] 3.1 Unit-тесты адреса сайта и генераторов.
- [x] 3.2 E2E: ответы `/robots.txt`, `/sitemap.xml`, `/llms.txt` и canonical главной.

## 4. Документация

- [x] 4.1 ADR о политике AI-краулеров, обновить разделы SEO и LLM в `docs/architecture.md`.

## 5. Проверка

- [x] 5.1 Выполнить `npm run verify`, проверить отказ сборки на некорректном адресе, `npx openspec validate seo-crawler-files --strict`; перечитать diff, открыть PR и дождаться зелёного CI.

## Workflow follow-up

- Архивировать change после merge PR и перевода issue #80 в Done.
