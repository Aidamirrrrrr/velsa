# Tasks

## 1. Соединение с базой

- [x] 1.1 Добавить `createSqliteAdapter` в `src/shared/api/sqliteAdapter.ts`: WAL при подключении, `busy_timeout` 5000 мс по умолчанию, проверка параметра; подключить фабрику в `src/shared/api/prisma.ts`.
- [x] 1.2 Добавить в `.gitignore` служебные файлы WAL `*.db-wal` и `*.db-shm`.

## 2. Повтор при занятости базы

- [x] 2.1 Добавить `withSqliteBusyRetry` и `isSqliteBusyError` в `src/shared/api/sqliteRetry.ts` с full jitter, ограничением попыток и проверкой параметров.

## 3. Тесты

- [x] 3.1 Unit-тесты утилиты повтора: коды занятости, задержки, исчерпание попыток, другие ошибки, некорректные параметры.
- [x] 3.2 Интеграционные тесты адаптера на реальном файле SQLite с блокировкой из отдельного процесса; алиас `server-only` в `vitest.config.mts`.

## 4. Документация

- [x] 4.1 Создать ADR `docs/decisions/0003-sqlite-concurrency.md`, обновить раздел «Конкурентность» в `docs/architecture.md`.

## 5. Проверка

- [ ] 5.1 Выполнить `npm run verify` и `npx openspec validate sqlite-concurrency --strict`, перечитать diff, открыть PR и дождаться зелёного CI.

## Workflow follow-up

- Архивировать change после merge PR и перевода issue #56 в Done.
