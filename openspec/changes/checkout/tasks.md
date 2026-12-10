# Tasks

## 1. Данные и сервер

- [x] 1.1 Модели `Order` и `OrderItem`, миграция `checkout_orders`.
- [x] 1.2 Вынести `contact` и `rateLimit` в `shared/lib`, перевести на них форму звонка без изменения API.
- [x] 1.3 `buildOrder`, проверка формы и состава, серверное действие `createOrder` с транзакцией, идемпотентностью и ограничением частоты.

## 2. Интерфейс

- [x] 2.1 `CheckoutForm` и страница `/checkout` по макету `1817:38326`; шаги покупки в `shared/config`.

## 3. Тесты и документация

- [x] 3.1 Unit, интеграционные на SQLite, компонентные и e2e-тесты; визуальная проверка на 1920 / 768 / 375.
- [x] 3.2 Обновить `docs/architecture.md`: оформление заказа и модель заказа.

## 4. Проверка

- [x] 4.1 Выполнить `npm run verify`, `npx openspec validate checkout --strict`, перечитать diff, открыть PR и дождаться зелёного CI.

## Workflow follow-up

- Архивировать change после merge PR и перевода issue #21 в Done.
