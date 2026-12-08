# Proposal

## Why

Текущий TypeScript 5 можно обновить в пределах версии, поддерживаемой установленным `typescript-eslint`. Исходное предложение Dependabot обновиться до TypeScript 7 выходит за peer-диапазон текущего lint-стека, поэтому фиксируем безопасный совместимый релиз 6.0.3.

## What Changes

- Обновить dev-зависимость `typescript` до `^6.0.3`.
- Пересобрать lockfile от актуального `main`, сохранив существующие версии ESLint и `typescript-eslint`.
- Обновить документацию стека TypeScript.

## Вне объёма

- Обновление ESLint, Next.js и пакетов `typescript-eslint`.
- Изменение исходников приложения или поведения в runtime.
- Переход на TypeScript 7.

## Capabilities

Изменений пользовательского поведения нет: обновляется только компилятор разработки. Delta-spec не создаётся (`skip_specs: true`).

## Impact

- `package.json`, `package-lock.json`, `README.md`.
- CI: lint, typecheck, unit-тесты, e2e и Turbopack build.

## Критерии приёмки

- Установленная версия TypeScript — 6.0.3; `typescript-eslint` остаётся в разрешённом peer-диапазоне `<6.1.0`.
- Обновление lockfile не понижает или не заменяет несвязанные зависимости.
- Lint, typecheck, unit-тесты, e2e, сборка и CI проходят.
