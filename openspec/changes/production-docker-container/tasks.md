# Tasks

## 1. Контракт контейнерной конфигурации

- [x] 1.1 Добавить тест конфигурации Docker и запустить его до реализации, подтвердив ожидаемое падение из-за отсутствующих файлов.
- [x] 1.2 Добавить multi-stage Dockerfile и `.dockerignore`; проверить Dockerfile и правила исключения тестом конфигурации.
- [x] 1.3 Добавить Compose migration/app services, named SQLite volume и HTTP healthcheck; проверить контракт Compose тестом и `docker compose config`.

## 2. Smoke и CI

- [ ] 2.1 Реализовать smoke script, который проверяет production HTTP 200, непривилегированный UID и сохранность записи SQLite после пересоздания app; запустить локально.
- [x] 2.2 Добавить Docker smoke job в CI и проверить корректность workflow статическим тестом и запуском полного `npm run verify`.

## 3. Документация и итоговая проверка

- [ ] 3.1 Добавить русское руководство локального Docker-запуска и ссылку из индекса docs; выполнить команды руководства.
- [ ] 3.2 Выполнить `npx openspec validate --strict`, Docker smoke script и `npm run verify`; исправить все ошибки.
- [x] 3.3 Перечитать diff и проверить критерии issue #147 перед созданием draft PR.

## Workflow follow-up

- После завершения review и testing заархивировать OpenSpec change.
