# Proposal

## Why

В `package.json` указан `better-sqlite3@^13.2.0`, а `@prisma/adapter-better-sqlite3@7.10.1` (последняя версия) требует `^12.6.0`. npm ставит две нативные сборки SQLite: приложение через адаптер работает с вложенной `12.11.1`, а корневая `13.2.0` нужна только как необязательный peer Prisma CLI (`>=9.0.0`). В production попадают обе сборки, CLI и приложение работают с разными версиями SQLite, а в Linux две копии SQLite в одном процессе не видят блокировок друг друга — на этом уже споткнулись тесты в PR #60 (задача #67, эпик #34).

## What Changes

- Корневая зависимость `better-sqlite3` приводится к диапазону адаптера `^12.6.0`; npm ставит одну копию `12.11.1` для приложения, адаптера и Prisma CLI.
- Из `allowScripts` удаляется запись `better-sqlite3@13.2.0`.
- Dependabot не предлагает мажорные обновления `better-sqlite3`; причина указана в `.github/dependabot.yml`.
- В `docs/architecture.md` описано правило версии драйвера.

### Вне объёма

- Обновление Prisma и адаптера.
- Переход на другой драйвер SQLite.

## Capabilities

### New Capabilities

Нет. Меняется только состав зависимостей; поведение приложения и требования `database-access` не меняются.

### Modified Capabilities

Нет.

## Impact

- `package.json`, `package-lock.json`, `.github/dependabot.yml`, `docs/architecture.md`.
- Из lockfile уходят `better-sqlite3@13.2.0` и `node-addon-api`; версия драйвера, с которой работает приложение, не меняется (`12.11.1`).
- Prisma CLI переходит с `13.2.0` на `12.11.1`, это в пределах его peer-диапазона `>=9.0.0`.

## Критерии приёмки

- `npm ls better-sqlite3` показывает одну версию 12.x для адаптера и Prisma CLI.
- Dependabot не предлагает мажорные обновления `better-sqlite3`, причина указана в конфиге.
- Интеграционные тесты SQLite и `npm run verify` проходят, CI зелёный.
- Правило версии драйвера описано в документации.
