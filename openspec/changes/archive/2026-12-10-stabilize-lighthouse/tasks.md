# Tasks

## 1. Стабилизация Lighthouse CI

- [x] 1.1 Настроить три прогона и `median-run`, сохранив пороги; проверить конфигурацию тестом и OpenSpec strict.
- [x] 1.2 Сопоставить несколько CI failure-артефактов по Performance, LCP, TBT и ресурсам; локальные Lighthouse прогоны дважды завершились timeout HeadlessChrome при HTTP 200. Повторяемая причина в UI-коде не выявлена, изменение страницы не подтверждено.
- [x] 1.3 Запустить `npm run verify` и `npm run test:e2e`; все проверки прошли, включая 288 unit-тестов, 83 e2e-теста и production build.

## Workflow follow-up

- После self-review перевести #133 в In review и открыть один draft PR в `main`; не мержить до Review и Testing.
- Утвердить устойчивость по трём прогонам Lighthouse в CI и оставить итоговые значения в PR; если median ниже 0.95, продолжить поиск причины до прохождения CI.
