# Tasks

## 1. Зависимости

- [x] 1.1 Привести `better-sqlite3` в `package.json` к `^12.6.0`, убрать `better-sqlite3@13.2.0` из `allowScripts`, обновить lockfile актуальной npm; проверить `npm ls better-sqlite3`.
- [x] 1.2 Добавить в `.github/dependabot.yml` ignore мажорных обновлений `better-sqlite3` с объяснением.

## 2. Документация

- [x] 2.1 Описать правило версии драйвера в `docs/architecture.md`.

## 3. Проверка

- [x] 3.1 Выполнить `npx prisma generate`, интеграционные тесты SQLite, `npm run verify` и `npx openspec validate single-sqlite-driver --strict`; перечитать diff, открыть PR и дождаться зелёного CI.

## Workflow follow-up

- Архивировать change после merge PR и перевода issue #67 в Done.
