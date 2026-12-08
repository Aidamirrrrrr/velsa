# Tasks

## 1. Обновление типов

- [x] 1.1 Обновить только dev-зависимость `@types/node` до `^26.6.11`; проверить `npm ls @types/node undici-types` и diff lockfile на отсутствие несвязанных обновлений.

## 2. Проверка совместимости

- [x] 2.1 На Node.js 24 выполнить `npm run verify` и `npm run test:e2e`; подтвердить typecheck и production-сборку.
- [x] 2.2 Проверить `npx openspec validate node-types-26 --strict` и `git diff --check`; затем открыть PR в `main` и дождаться зелёного CI.

## Workflow follow-up

- После squash merge архивировать change, проверить архив и перевести issue #59 в Done.
