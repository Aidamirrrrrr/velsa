# Tasks

## 1. Обновление инструмента и документации

- [x] 1.1 Обновить `typescript` до `^6.0.3` штатным npm install; проверить `npm ls typescript typescript-eslint` и отсутствие понижений `typescript-eslint` в lockfile.
- [x] 1.2 Обновить строку стека TypeScript в `README.md`; сверить документированную major-версию с `package.json`.

## 2. Проверка

- [x] 2.1 Запустить `npm run verify`, `npm run test:e2e`, `npx openspec validate typescript-6 --strict` и `git diff --check`; убедиться, что все завершилось успешно.
- [ ] 2.2 Открыть PR в `main` с `Closes #58` и проверить успешные lint, typecheck, unit, e2e и build jobs CI.

## Workflow follow-up

- После merge синхронизировать или архивировать change по результатам lifecycle OpenSpec и перевести issue #58 в Done.
