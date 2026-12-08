# Tasks

## 1. Токены и инвентаризация кита

- [x] 1.1 Перенести 83 paint-стиля и 61 text-стиль в CSS custom properties, настроить локальные Inter/Onest и создать `docs/02-design-system.md` с проверяемым соответствием имя Figma → токен → значение; проверить количество записей и семантические алиасы.
- [x] 1.2 Экспортировать именованные иконки Figma в SVG, создать typed registry и Icon API для размеров 16/24/32/48; добавить тесты каталога и описать все component set в документации.

## 2. Действия и поля формы

- [x] 2.1 Реализовать Button и Link по вариантам Figma; написать тесты типов, размеров, иконок, disabled и focus-состояний и добавить API в `docs/02-design-system.md`.
- [x] 2.2 Реализовать TextField, TextArea и Select с label/description/error/disabled состояниями; тестами проверить доступные связи, value и состояния, затем описать API.

## 3. Базовые controls и навигация

- [x] 3.1 Реализовать Checkbox, Radio и Toggle на семантических input; тестами проверить клавиатуру, checked/disabled/error и доступные подписи, обновить каталог компонентов.
- [x] 3.2 Реализовать Pagination, Navigation, Dropdown и Modal; тестами проверить порядок фокуса, выбор/активный пункт и закрытие диалога, обновить каталог компонентов.

## 4. Интеграционная проверка

- [x] 4.1 Запустить `npm run specs:validate`, lint, typecheck, unit tests, e2e и Turbopack build; проверить отсутствие переполнения и геометрию компонентов на 1920/768/375, сверить варианты и состояния с Figwright-контекстом.

## Workflow follow-up

- Архивировать change после merge PR и перевода issue #44 в Done.
