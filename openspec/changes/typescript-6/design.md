# Design

## Context

`typescript` — dev-зависимость. `package-lock.json` фиксирует `typescript-eslint@8.75.0`, чей peer-диапазон TypeScript — `>=4.8.4 <6.1.0`. Runtime CI — Node.js 24. Подробнее см. `proposal.md`.

## Goals / Non-Goals

**Goals:**

- Установить TypeScript 6.0.3, не обновляя другие инструменты.
- Сохранить чистое разрешение lockfile с существующей версией `typescript-eslint`.

**Non-Goals:**

- Менять runtime-код, Prisma Client, зависимости приложения или версию Node.js.
- Переписывать lockfile вручную.

## Decisions

- Использовать `npm install --save-dev typescript@^6.0.3` из ветки на актуальном `main`, чтобы npm разрешил lockfile в контексте актуальных зависимостей, а не старой Dependabot-ветки.
- Не менять `typescript-eslint`: 6.0.3 попадает в его зафиксированный peer-диапазон, тогда как TypeScript 7 — нет.
- Обновить README-строку стека TypeScript, чтобы документация отражала фактическую версию инструмента.
- SEO и метаданные не меняются: обновляется только dev-инструмент.
- Установка и выполнение TypeScript не обрабатывают пользовательский ввод и не меняют security boundary приложения. Проверить package diff и CI, чтобы не включить зависимости в runtime.
- Гонки, транзакции и идемпотентность неприменимы: изменения изолированы от исполняемых операций приложения.
- Миграции данных отсутствуют. Обратная совместимость проверяется существующими lint, typecheck, unit/e2e и сборкой на Node.js 24.

## Risks / Trade-offs

- Новая версия компилятора может выявить несовместимости типов → запустить полный `npm run verify` и e2e до открытия PR.
- Устаревшая ветка Dependabot имеет дрейф lockfile → собрать lockfile заново от `origin/main` и проверить версии `typescript-eslint` до публикации.

## Migration Plan

Изменить devDependency и lockfile, выполнить полный verify и CI, влить PR через squash. При регрессии вернуть TypeScript 5 и соответствующую запись lockfile отдельным PR.
