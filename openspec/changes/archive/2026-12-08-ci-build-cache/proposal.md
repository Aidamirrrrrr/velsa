# Proposal

## Why

Каждый CI-прогон дважды собирает приложение и заново скачивает браузер Playwright. Кэш npm уже настроен, но повторная сборка Next.js и загрузка браузера всё ещё замедляют обратную связь.

## What Changes

- Кэшировать `.next/cache` для повторных Turbopack-сборок.
- Передавать production build из `quality` в Lighthouse job, чтобы не собирать приложение второй раз.
- Кэшировать браузеры Playwright между CI-прогонами.

## Capabilities

### New Capabilities

Нет. Меняется только инфраструктура CI.

### Modified Capabilities

Нет.

## Impact

- Затрагивается `.github/workflows/ci.yml`.
- Пользовательское поведение и runtime приложения не меняются; новые зависимости не нужны.

## Критерии приёмки

- Next.js build cache восстанавливается по ключу, учитывающему ОС и lockfile.
- Сборка выполняется один раз, а Lighthouse использует build artifact из `quality`.
- Playwright повторно использует совместимый браузерный кэш.
- Холодный CI-прогон и прогон с cache hit сохраняют все текущие проверки.
