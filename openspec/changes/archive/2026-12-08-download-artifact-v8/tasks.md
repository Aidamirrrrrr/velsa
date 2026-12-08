# Tasks

## 1. Workflow и документация

- [x] 1.1 Обновить `actions/download-artifact` до v8, сохранив `name: next-build` и `path: .next`; проверить ограниченный diff workflow.
- [x] 1.2 Обновить раздел CI в `docs/architecture.md`, описав передачу production build artifact между jobs; сверить текст с `.github/workflows/ci.yml`.

## 2. Проверка

- [x] 2.1 Запустить `npm run verify`, `npm run test:e2e`, `npx openspec validate download-artifact-v8 --strict` и `git diff --check`; убедиться, что все команды завершились успешно.
- [x] 2.2 Открыть PR в `main` с `Closes #57` и проверить, что quality, e2e и Lighthouse CI прошли, а Lighthouse использовал скачанный artifact `next-build`.

## Workflow follow-up

- После merge синхронизировать или архивировать change по результатам lifecycle OpenSpec и перевести issue #57 в Done.
