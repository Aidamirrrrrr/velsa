# Design

## Context

Workflow `CI` собирает приложение в job `quality`, публикует artifact `next-build`, а независимый job `lighthouse` загружает его для Lighthouse CI. Оба jobs используют GitHub-hosted runners на Node.js 24. Подробности причины обновления см. в `proposal.md`.

## Goals / Non-Goals

**Goals:**

- Перевести загрузку build artifact на `actions/download-artifact@v8`.
- Сохранить контракт между jobs: имя artifact `next-build`, каталог назначения `.next` и порядок `quality` → `lighthouse`.

**Non-Goals:**

- Изменение сборки приложения, требований SEO, метаданных или runtime.
- Изменение upload action, кэшей, retention и других jobs.

## Decisions

- Обновить только версию шага `Download Next.js build`; параметры загрузки остаются прежними. Отдельный или дополнительный artifact не вводится.
- Проверять совместимость реальным workflow CI: job `quality` должен загрузить собранное приложение, а job `lighthouse` — скачать его и выполнить Lighthouse CI.
- SEO и метаданные не затрагиваются: меняется только инструмент CI вне runtime приложения.
- Входные данные приложения не обрабатываются. Workflow сохраняет минимальное разрешение `contents: read`; передаваемый artifact содержит результат сборки приложения.
- Гонки и транзакции данных приложения неприменимы. Зависимость jobs `needs: quality` сериализует публикацию и загрузку; concurrency workflow сохраняется.
- Миграция приложения и базы данных не нужна. Контракт artifact остаётся обратно совместимым, поскольку его имя, содержимое и путь не меняются.
- Если v8 ломает загрузку artifact в текущем workflow, откатить только pin на `actions/download-artifact@v7` отдельным PR.

## Risks / Trade-offs

- Изменившееся поведение проверки digest может завершить загрузку ошибкой при повреждённом artifact → это безопаснее незаметно принять повреждённую сборку; CI проверит успешный штатный сценарий.
- Изменения GitHub-hosted action могут проявиться только в полном workflow → дождаться завершения всех jobs CI перед merge.

## Migration Plan

Изменить версию action, прогнать полный CI и объединить PR через squash. Миграции данных и изменения runtime отсутствуют. При регрессии вернуть версию v7 и повторить CI.
