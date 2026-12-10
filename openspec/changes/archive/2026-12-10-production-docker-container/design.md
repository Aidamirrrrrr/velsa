# Design

## Context

Текущая конфигурация Prisma уже читает `DATABASE_URL` и создаёт SQLite-адаптер в `src/shared/api/prisma.ts`; сборка Next.js выполняется командами `build` и `start`. Docker-конфигурации нет. Общая CI workflow разделяет quality, e2e и Lighthouse jobs.

## Goals / Non-Goals

**Goals:** получить компактный production runtime, перед запуском применить существующие миграции, сохранить SQLite в named volume, проверить HTTP и сохранность данных при пересоздании приложения.

**Non-Goals:** менять Prisma schema, подключение или локальное значение по умолчанию; менять поведение приложения вне Docker; готовить инфраструктуру реального VPS.

## Decisions

- Использовать Next.js `output: "standalone"` и multi-stage Dockerfile: отдельные зависимости/build, runner и migration target. Официальное руководство Next.js 16 описывает Docker как поддерживаемый способ развертывания и standalone output как минимальный production-набор файлов.
- Runner основан на Node.js 24 slim и запускается пользователем `node`. В build context исключаются `.env*`, `.git`, `node_modules`, `.next`, локальные базы и артефакты разработчика. В образ runner копируются только standalone output и статические assets.
- Compose требует `DATABASE_URL` из окружения и привязывает SQLite к пути `/data/velsa.sqlite`; тот же named volume монтируется в migration и app. Отдельный одноразовый migration service использует тот же Dockerfile target с Prisma CLI и существующий `prisma.config.ts`, запускает `prisma migrate deploy`, а app зависит от успешного завершения миграций. Альтернатива — ручная миграция перед запуском; она не даёт воспроизводимого первого запуска и чаще расходится с CI.
- App healthcheck выполняет локальный HTTP-запрос Node.js на `/`. CI smoke script собирает Compose, ждёт `healthy`, проверяет HTTP 200, UID процесса и запись в SQLite до и после force-recreate app. Для изоляции теста задаётся отдельное имя Compose project; trap удаляет только его контейнеры и volume.
- CI добавляет независимый Docker smoke job на стандартном Ubuntu runner. Он не использует registry, реальные секреты, домен или deploy credentials.
- `docs/guides/docker.md` описывает переменную `DATABASE_URL`, команды сборки/запуска/проверки/остановки и сохранность named volume. `docs/README.md` ссылается на руководство.

### SEO и метаданные

Существующие SSR/metadata, canonical и заголовки остаются частью приложения без изменений. Docker не переписывает ответы и не создаёт публичный адрес сайта; `NEXT_PUBLIC_SITE_URL` по-прежнему задаётся только для build/runtime нужд по существующим правилам. Проверка главной страницы подтверждает доступность HTML, но не заменяет SEO-аудит.

### Безопасность и входные данные

Build context исключает файлы окружения и локальные секреты; Compose требует явно передать только путь SQLite. URL не принимает пользовательские параметры приложения, конфигурация передаётся существующему Prisma config как окружение. Runner работает без root и не содержит Git-метаданные. CI использует фиктивный локальный SQLite URL и не требует секретов.

### Гонки, транзакции и идемпотентность

Prisma migrations запускаются одним завершённым service до старта app. Prisma Migrate отслеживает применённые миграции; повторный запуск migration service безопасен. Миграции не пересекаются с обработкой запросов app благодаря `depends_on: service_completed_successfully`. Текущие транзакции и SQLite WAL/busy_timeout остаются в существующем слое доступа к данным. Один процесс web-приложения использует один persistent volume.

### Тестовый план

- Vitest проверяет наличие обязательных правил исключения build context, непривилегированного пользователя, обязательной DATABASE_URL, named volume, healthcheck, migration dependency и CI smoke job.
- Container smoke script поднимает production Compose, ждёт healthy, проверяет HTTP 200 и uid процесса, записывает строку в SQLite, пересоздаёт app и подтверждает сохранность строки.
- Локально выполнить smoke script и полный `npm run verify`; CI запускает тот же script на Ubuntu с Docker Compose.
- Валидировать change командой `npx openspec validate --strict`.

### Миграции и обратная совместимость

Prisma schema и миграции не изменяются. Migration service применяет уже существующие файлы `prisma/migrations` к файлу, путь которого задан `DATABASE_URL`. Ранее созданная база, подключенная по этому же URL и находящаяся в томе, сохраняется; остановка и пересоздание контейнера не удаляют именованный volume. Для полной очистки локального демонстрационного состояния документация укажет отдельную команду `docker compose down --volumes`.

## Risks / Trade-offs

- [Нативная сборка SQLite-зависимости может зависеть от libc/Node ABI] → build и runtime используют одну и ту же базовую Node.js 24 slim.
- [Ошибка миграции блокирует app] → Compose показывает статус migration service; документация описывает просмотр логов через `docker compose logs migrate`.
- [SQLite остаётся однопроцессной БД] → Compose запускает один app instance, а масштабирование вынесено за scope задачи.
- [Standalone tracing может не включить Prisma runtime assets] → image build и полноценный HTTP smoke используют production runner, поэтому проблема проявится до merge.

## Migration Plan

1. Добавить Dockerfile, `.dockerignore`, `compose.yaml` и CI smoke job без изменения схемы данных.
2. Выполнить локальную сборку и проверить существующие миграции на named volume через smoke script.
3. При откате прекратить Compose и вернуть исходный код; данные тома остаются локально, приложение вне контейнера продолжает запускаться по прежней конфигурации.
4. Очистка тестового локального состояния выполняется только явной командой `docker compose down --volumes`.
