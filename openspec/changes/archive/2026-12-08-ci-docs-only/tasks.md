# Tasks

## 1. Классификатор и CI workflow

- [x] 1.1 Добавить unit-тесты классификации документационных, исходных, конфигурационных, неизвестных и пустых наборов путей; сначала подтвердить ожидаемое падение `npm test -- scripts/ci/change-scope.test.ts`.
- [x] 1.2 Реализовать fail-closed классификатор и подключить outputs к quality/e2e/Lighthouse jobs; проверить тесты, сохранение имён CI jobs и отсутствие workflow-level path-фильтра.
- [x] 1.3 Документировать allowlist и гарантии полного CI для кода и push в `main`; проверить `npm run format:check`.

## 2. Проверка

- [x] 2.1 Запустить `npm run verify` и `npm run test:e2e`; подтвердить unit-тесты, линтер, typecheck и Turbopack build.
- [x] 2.2 Проверить `npx openspec validate ci-docs-only --strict`, `git diff --check`, полный CI на PR и пройти статусы Review/Testing.

## Workflow follow-up

- После merge архивировать change, проверить `openspec validate --all` и перевести issue #73 в Done.
