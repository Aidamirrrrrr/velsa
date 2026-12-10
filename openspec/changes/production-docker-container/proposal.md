# Proposal

## Why

Для проверки перед настройкой VPS проекту нужен воспроизводимый production-запуск Next.js через Docker. Сейчас нет контейнерного образа и Compose-конфигурации, которые изолируют секреты, сохраняют SQLite и подтверждают готовность приложения.

## What Changes

- Добавить многоэтапный production Dockerfile с минимальным runtime-образом и запуском от непривилегированного пользователя.
- Исключить секреты, Git-метаданные, локальные зависимости и SQLite-файлы из build context.
- Добавить Compose-сервис с обязательным `DATABASE_URL`, именованным томом для SQLite и HTTP healthcheck.
- Автоматизировать сборку и smoke-проверку Compose в CI.
- Документировать на русском языке локальные сборку, запуск и остановку.

## Capabilities

### New Capabilities

- `production-deployment`: production-контейнер, Compose-запуск и автоматическая проверка доступности.

### Modified Capabilities

## Impact

Добавятся Dockerfile, `.dockerignore`, `compose.yaml`, CI job и русское руководство в `docs/guides/`. Изменения не меняют обычный локальный запуск Next.js, не добавляют второй механизм выбора БД и не затрагивают nginx, DNS, TLS или развертывание на сервере.
