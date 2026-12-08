# Tasks

## 1. Форматтер и команды

- [x] 1.1 Добавить Prettier, `.prettierrc.json`, `.prettierignore` и команду `format:check`; проверить, что исходный неотформатированный код обнаруживается как ошибка.
- [x] 1.2 Добавить команды `format` и `format:prisma`, используя штатную read-only проверку `prisma format --check`; убедиться, что проверка оставляет исходный файл неизменным.

## 2. Форматирование и автоматическая проверка

- [x] 2.1 Отформатировать поддерживаемые отслеживаемые исходники и конфигурации, включая CSS, TSX, JSON, Markdown и YAML; проверить `npm run format:check`.
- [x] 2.2 Добавить `npm run format:check` в quality job CI; проверить синтаксис workflow и локальный запуск команды.
- [x] 2.3 Добавить в README короткую инструкцию по форматированию и проверке; проверить соответствие команд `package.json`.

## 3. Проверка проекта

- [x] 3.1 Запустить OpenSpec strict validation, lint, typecheck, unit, e2e и Turbopack build; проверить, что форматирование не меняет поведение приложения.

## Workflow follow-up

- Создать PR в `main`, пройти CI и self-review, после merge заархивировать OpenSpec change и перевести issue #51 в Done.
