# Proposal

## Why

В `@types/node` есть обновление до версии 26.6.11. Нужно заменить декларации Node.js 24 на актуальные типы и подтвердить совместимость с Node.js 24, который запускает CI.

## What Changes

- Обновить только dev-зависимость `@types/node` до `^26.6.11` и согласовать lockfile, включая `undici-types`.
- Проверить typecheck и сборку на Node.js 24.

## Capabilities

Новые и изменяемые системные требования отсутствуют: обновляются только типы для разработки, поведение приложения не меняется. Delta-spec не создаётся (`skip_specs: true`).

## Impact

- `package.json` и `package-lock.json`.
- Локальная проверка на Node.js 24 и GitHub Actions CI.
