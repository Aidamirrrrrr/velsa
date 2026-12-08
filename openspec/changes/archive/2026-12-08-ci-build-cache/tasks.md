# Tasks

## 1. Настройка CI-кэшей

- [x] 1.1 Добавить кэш `.next/cache` с ключом ОС и lockfile; проверить, что workflow сохраняет Turbopack build cache.
- [x] 1.2 Передавать `.next` artifact из `quality` в `lighthouse`, убрать второй `npm run build` и добавить кэш Playwright; проверить корректные пути загрузки и восстановления.

## 2. Проверка workflow

- [x] 2.1 Проверить PR на холодном кэше: все jobs проходят, build выполняется один раз, e2e и Lighthouse запускаются.
- [x] 2.2 Повторно запустить workflow и проверить по логам cache hit для Next.js и Playwright, при этом проверки приложения остаются обязательными.

## Workflow follow-up

- Архивировать change после merge PR и проверки второго прогона с cache hit.
