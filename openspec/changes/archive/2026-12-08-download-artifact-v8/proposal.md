# Proposal

## Why

CI использует `actions/download-artifact@v7`, а актуальная версия action — v8. Обновление затрагивает только восстановление уже собираемого Next.js build artifact в job Lighthouse; проверки CI подтвердят совместимость новой версии с текущим workflow.

## What Changes

- Обновить версию `actions/download-artifact` до v8 в job Lighthouse.
- Сохранить имя и путь build artifact без изменений.
- Проверить полный GitHub Actions workflow, включая передачу артефакта между jobs.

## Вне объёма

- Изменение приложения, состава artifact, параметров кэширования или версии `actions/upload-artifact`.
- Изменение требований продукта и пользовательского поведения.

## Capabilities

Изменений пользовательского поведения нет. Это обновление инструмента CI; требования продукта не меняются, поэтому delta-spec не создаётся (`skip_specs: true`).

## Impact

- `.github/workflows/ci.yml`.
- GitHub Actions: скачивание artifact с именем `next-build` в job Lighthouse.

## Критерии приёмки

- Workflow использует `actions/download-artifact@v8` и сохраняет прежние параметры `name` и `path`.
- Job Lighthouse успешно скачивает артефакт, созданный job quality.
- Изменение проходит CI; остальные jobs workflow не затронуты.
