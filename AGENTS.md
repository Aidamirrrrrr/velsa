# AGENTS.md — правила работы над Velsa

## 1. Проект и ссылки

- **Репозиторий:** https://github.com/Aidamirrrrrr/velsa
- **Доска задач (Kanban):** https://github.com/users/Aidamirrrrrr/projects/1/views/1?system_template=kanban
- **Задачи:** создаются как GitHub Issues в репозитории и добавляются на доску.
- **Документация проекта:** `docs/`
- **Спецификации:** `openspec/specs/`, изменения задач — `openspec/changes/`
- **Стек:** Next.js 16 (App Router), React 19, TypeScript (strict), CSS, RTK Query, Zustand, Prisma 7 + SQLite, Vitest + Testing Library, Playwright, ESLint.

Один issue на доске — одна задача, одна ветка, одна спецификация, один PR. Номер issue используется в названии ветки.

## 2. Язык и оформление

- Вся документация, README, AGENTS.md, спецификации, комментарии JSDoc и тексты интерфейса — **на русском языке**.
- Код, имена переменных, ветки и сообщения коммитов — **на английском**.
- Эмодзи и смайлы в документации, спецификациях и skills **не используем**. Вместо них — текст: «Да», «Нет», «Важно».
- Заголовки и ключевые слова требований в спецификациях (`SHALL`, `MUST`) остаются на английском, как требует OpenSpec.

## 3. Жизненный цикл задачи и статусы

Статус на доске меняется сразу при переходе на следующий этап, а не в конце.

| Этап                         | Статус на доске | Что происходит                                                  |
| ---------------------------- | --------------- | --------------------------------------------------------------- |
| Задача описана, но не готова | Backlog         | есть идея, нет критериев приёмки                                |
| Готова к работе              | Ready           | есть описание, критерии и зависимости                           |
| Взята в работу               | In Progress     | создана ветка и спецификация, идёт реализация                   |
| PR открыт                    | In Review       | идёт self-review, CI и ревью                                    |
| Проверка результата          | Testing         | ручная проверка, e2e, проверка на 1920/768/375                  |
| Завершено                    | Done            | PR смержен, спецификация заархивирована, документация обновлена |

Если на доске другие названия колонок, использовать ближайшие по смыслу. Если нужного этапа нет — добавить колонку, а не пропускать этап.

Правила:

- Не брать в работу задачу без критериев приёмки.
- Не начинать реализацию без спецификации.
- Не мержить PR, пока статус не прошёл Review и Testing.
- После merge перевести задачу в Done и заархивировать change в OpenSpec.

## 4. Спецификации через OpenSpec

Каждая задача начинается со спецификации. Для этого используем OpenSpec.

1. Создать change: `/openspec-propose <change-id>` или `openspec new change <change-id>`.
2. Заполнить артефакты в `openspec/changes/<change-id>/`:
    - `proposal.md` — зачем делаем, что меняется, что вне scope;
    - `specs/` — требования и сценарии (delta specs);
    - `design.md` — техническое решение;
    - `tasks.md` — пошаговый чек-лист реализации.
3. В `design.md` обязательно отразить:
    - влияние на SEO и метаданные;
    - безопасность и проверку входных данных;
    - гонки, транзакции и идемпотентность;
    - тестовый план;
    - миграции и обратную совместимость.
4. Перед PR выполнить `npx openspec validate --strict`.
5. После merge и проверки — `/openspec-archive-change` или `openspec archive <change-id>`.

Хранение:

- живые требования — `openspec/specs/<capability>/spec.md`;
- спецификация конкретной задачи — `openspec/changes/<change-id>/`;
- завершённые изменения — `openspec/changes/archive/`.

Один change соответствует одной задаче, одной ветке и одному PR. Не смешивать несколько задач в одном change.

## 5. Ветки

Формат: `<type>/<issue>-<short-slug>`, где `issue` — номер GitHub Issue (он же карточка на доске).

| Тип        | Когда                                  |
| ---------- | -------------------------------------- |
| `feat`     | новая функциональность                 |
| `fix`      | исправление бага                       |
| `refactor` | изменение кода без изменения поведения |
| `chore`    | инфраструктура, зависимости, конфиги   |
| `docs`     | документация                           |
| `test`     | только тесты                           |
| `perf`     | производительность                     |

Примеры: `feat/12-catalog-filters`, `fix/34-cart-total`, `chore/7-ci`.

## 6. Коммиты

Используем **Conventional Commits**, сообщения **на английском языке**, в повелительном наклонении.

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

- `type`: `feat`, `fix`, `chore`, `refactor`, `docs`, `test`, `perf`, `build`, `ci`.
- `scope`: модуль или слой (`catalog`, `cart`, `auth`, `shared`, `prisma`, `ci`).
- `subject`: до 72 символов, без точки в конце.
- Один коммит — одно логическое изменение.

Примеры:

```
feat(catalog): add price range filter
fix(cart): recalculate total after item removal
chore(ci): add typecheck and unit test jobs
docs(agents): describe branch and commit rules
```

## 7. Pull request, ревью и тестирование

- PR всегда в `main`, из ветки задачи.
- Название PR — по формату коммита.
- В описании: что сделано, как проверить, ссылка на задачу (`Closes #12`), скриншоты для UI.
- Merge — только **squash**, чтобы история `main` оставалась линейной.
- Прямой push в `main` запрещён. Force push в общие ветки запрещён.

Ревью и тестирование проводим сами:

1. Перед открытием PR агент перечитывает собственный diff.
2. Проверяет соответствие спецификации и критериям приёмки.
3. Запускает lint, typecheck, unit-тесты, e2e и build.
4. Проверяет UI на 1920 / 768 / 375.
5. Оставляет в PR результаты проверок и найденные ограничения.
6. После открытия PR повторно просматривает diff в GitHub и исправляет замечания.
7. Merge — только после зелёного CI и завершённого self-review.
8. CI блокирует merge, если не проходят lint, typecheck, тесты, сборка или Lighthouse.

## 8. Тесты — обязательны

- Новая бизнес-логика, стор, хуки, утилиты — unit-тесты на Vitest.
- Компоненты с состоянием и взаимодействием — component-тесты на Testing Library.
- Критические сценарии (каталог, карточка, корзина, оформление) — e2e на Playwright в `tests/e2e`.
- Багфикс начинается с теста, воспроизводящего баг.
- Тесты лежат рядом с кодом: `*.test.ts(x)`; e2e — в `tests/e2e`.
- Команды: `npm test`, `npm run test:e2e`.
- Цель — проверка поведения, а не 100% покрытия.

## 9. Код и компоненты

- Компонентный подход: маленькие компоненты с одной ответственностью, композиция вместо копирования.
- Server Components по умолчанию. `"use client"` — только для хуков, событий и браузерных API.
- TypeScript strict: без `any`, без `@ts-ignore` без объяснения.
- Именованные экспорты; default export — только для страниц и лейаутов Next.js.
- Импорты через алиас `@/`.
- Стили пишем на CSS, компонентные правила размещаем рядом с UI-слоем. Цвета и типографику берём из CSS-переменных в `src/shared/ui/tokens.css`; значения из Figma не дублируем.
- CSS-классы именуем по BEM: `block__element--modifier`, kebab-case, без camelCase. Блок глобального кита — `ui-`, классы приложения в `globals.css` — `app-`, утилиты — `u-`. В CSS-модулях блоком считается компонент или виджет: `.header__top-bar`, в TSX — `styles["header__top-bar"]`.
- Имена: компоненты `PascalCase`, хуки `useSomething`, сторы `somethingStore`, файлы компонентов `PascalCase.tsx`.
- Доступность: семантические теги, `label` у полей, видимый фокус, `alt` у изображений.
- Форматирование исходников и документации выполняется через `npm run format`; перед commit и в CI используется `npm run format:check`.

## 10. Feature-Sliced Design

```
src/
  app/        # Next.js App Router, провайдеры, глобальные стили (FSD app)
  views/      # FSD pages: композиции страниц (не src/pages, чтобы Next не принял за Pages Router)
  widgets/    # крупные самостоятельные блоки
  features/   # пользовательские сценарии
  entities/   # бизнес-сущности (product, cart, order, user)
  shared/     # инфраструктура (ui, api, lib, config, store)
```

Правила:

- Импорт только вниз по слоям: `views → widgets → features → entities → shared`.
- Внутри одного слоя слайсы не импортируют друг друга напрямую; для связей сущностей — `@x`.
- У каждого слайса есть публичный API — `index.ts`. Импорт из внутренних файлов чужого слайса запрещён.
- Сегменты внутри слайса: `ui`, `api`, `model`, `lib`, `config`.
- Сначала держим код в `views`/`widgets`, выносим в `features`/`entities` только при реальном переиспользовании.

## 11. Инженерные требования

### SEO

- У каждой страницы уникальные `title`, `description`, canonical и Open Graph.
- Один `h1` на страницу, корректная иерархия заголовков.
- Осмысленные URL, `alt` у изображений, семантическая разметка.
- `sitemap.xml`, `robots.txt`, JSON-LD (`Organization`, `BreadcrumbList`, `Product`).
- SSR/ISR для индексируемого контента, контроль Core Web Vitals.
- `lang="ru"` и русские метаданные.
- Индексируемый контент рендерится на сервере и доступен без выполнения клиентского JavaScript.

### Оптимизация для LLM и поисковых ассистентов

- Контент должен быть фактическим, структурированным и понятным без визуального контекста.
- Используем семантические заголовки, списки, таблицы характеристик и короткие однозначные ответы.
- Добавляем `llms.txt` и структурированные данные, чтобы ассистенты корректно понимали каталог и услуги.
- Указываем сущности явно: бренд, категория, модель, размеры, цена, наличие, доставка.
- Не скрываем основной текст за клиентским рендерингом, бесконечной прокруткой или модалками.
- Для товаров и категорий используем стабильные URL и canonical.
- В `robots.txt` отдельно проверяем политику для AI-краулеров (GPTBot, ClaudeBot, PerplexityBot и другие).
- Пишем FAQ и описания так, чтобы их можно было процитировать как готовый ответ.

### PageSpeed и производительность

- Цель: Lighthouse Performance, Accessibility и Best Practices не ниже 95, SEO — 100.
- Core Web Vitals: LCP < 2.5 с, CLS < 0.1, INP < 200 мс.
- Server Components по умолчанию, клиентский JavaScript — минимальный.
- Изображения через `next/image`, правильные размеры, `priority` только для LCP.
- Шрифты локальные или через `next/font`, без layout shift.
- Код splitting, ленивая загрузка тяжёлых блоков, кэширование и ISR.
- Регрессии проверяются Lighthouse CI в GitHub Actions.

### Безопасность

- Секреты и доступ к БД — только на сервере (`server-only`).
- Входные данные валидируются на сервере, ошибки не раскрывают внутренности.
- Мутации защищены от CSRF, чувствительные операции — с проверкой прав.
- Ограничение частоты запросов для форм, авторизации и поиска.
- Безопасные заголовки ответа, отключён `X-Powered-By`.
- Prisma использует параметризованные запросы; SQL-конкатенация запрещена.
- Зависимости проверяются на уязвимости в CI.

### Гонки и транзакции

- Никаких проверок «прочитал — потом записал» без транзакции.
- Многошаговые операции (заказ, списание остатков, корзина) — в `prisma.$transaction`.
- Уникальные ограничения и идемпотентные ключи для заказов и платежей.
- Повторные вебхуки и повторные отправки форм не создают дубли.
- Для SQLite: WAL, `busy_timeout`, короткие транзакции, обработка `SQLITE_BUSY` с retry.
- Внешние вызовы не держим внутри транзакции.

### Производительность и доступность

- Server Components, оптимизация изображений, ленивая загрузка, кэширование.
- Клавиатурная доступность, видимый фокус, контраст не ниже 4.5:1.
- Уважаем `prefers-reduced-motion`.

## 12. База данных

- Схема: `prisma/schema.prisma`, провайдер SQLite.
- Миграции: `npm run prisma:migrate -- --name <migration_name>`.
- Клиент генерируется в `src/generated/prisma` и не коммитится; вручную не редактируется.
- Единый экземпляр клиента — `src/shared/api/prisma.ts`.
- Переменные окружения — из `.env.example`; `.env` в git не попадает.
- Изменения схемы сопровождаются миграцией, обновлением типов и тестами.

## 13. Документация в docs/

Важные аспекты проекта документируются в `docs/`:

```
docs/
  README.md                  # индекс документации и правила
  architecture.md            # архитектура, слои, потоки данных
  decisions/                 # ADR: принятые решения и альтернативы
    0001-project-foundation.md
  guides/                    # практические руководства
  api/                       # описание API и контрактов
```

Правила:

- Документируем архитектуру, модель данных, интеграции, безопасность, SEO, деплой и неочевидные решения.
- ADR именуем `NNNN-kebab-case.md`; в нём контекст, решение, альтернативы, последствия.
- Документация обновляется в том же PR, что и код.
- Устаревшие документы удаляем или помечаем актуальный статус.

## 14. Команды

| Команда                   | Что делает                                        |
| ------------------------- | ------------------------------------------------- |
| `npm run dev`             | dev-сервер                                        |
| `npm run build`           | production-сборка                                 |
| `npm run lint`            | ESLint                                            |
| `npm run typecheck`       | генерация типов Next + `tsc --noEmit`             |
| `npm test`                | unit/component-тесты (Vitest)                     |
| `npm run test:watch`      | Vitest в watch-режиме                             |
| `npm run test:e2e`        | Playwright                                        |
| `npm run lighthouse`      | Lighthouse CI                                     |
| `npm run verify`          | lint, specs, types, тесты и сборка одной командой |
| `npm run format`          | форматирование кода, документации и Prisma schema |
| `npm run format:check`    | проверка форматирования без изменения файлов      |
| `npm run prisma:generate` | генерация Prisma Client                           |
| `npm run prisma:migrate`  | миграции                                          |
| `npm run prisma:studio`   | Prisma Studio                                     |
| `npm run specs:validate`  | проверка спецификаций                             |

## 15. Definition of Done

- [ ] Задача на доске прошла статусы Ready → In Progress → In Review → Testing → Done.
- [ ] Создана и заполнена спецификация OpenSpec.
- [ ] Ветка названа по правилам, PR оформлен и смержен squash-коммитом.
- [ ] Код соответствует FSD и не нарушает границы слоёв.
- [ ] Нет `any`, хардкода цветов и отступов вне токенов.
- [ ] Есть тесты на новое поведение; lint, typecheck, unit, e2e и build зелёные.
- [ ] Проверены SEO, LLM-оптимизация, безопасность, гонки и транзакции.
- [ ] Lighthouse: Performance, Accessibility и Best Practices не ниже 95, SEO — 100.
- [ ] UI проверен на 1920 / 768 / 375.
- [ ] Обновлены `docs/` и спецификация; change заархивирован.
- [ ] Нет ошибок в консоли и hydration mismatch.

## 16. Установленные skills

Лежат в `.agents/skills`, версии зафиксированы в `skills-lock.json`. Эмодзи из текстов skills удалены.

| Skill                            | Когда использовать                                     |
| -------------------------------- | ------------------------------------------------------ |
| `feature-sliced-design`          | структура кода, слои, слайсы, публичные API            |
| `prisma-orm-setup`               | подключение БД, конфиг Prisma, диагностика подключения |
| `prisma-cli`                     | миграции, generate, studio, команды CLI                |
| `prisma-client-api`              | запросы, типы и API Prisma Client                      |
| `test-driven-development`        | TDD-цикл, тесты до реализации                          |
| `verification-before-completion` | проверка результата перед сдачей задачи                |
| `playwright-best-practices`      | e2e-тесты, селекторы, CI, flaky-тесты                  |
| `openspec`                       | обзор spec-driven workflow                             |
| `openspec-propose`               | создать спецификацию задачи                            |
| `openspec-explore`               | исследование перед спецификацией                       |
| `openspec-apply-change`          | реализация по спецификации                             |
| `openspec-update-change`         | правка спецификации                                    |
| `openspec-sync-specs`            | синхронизация требований                               |
| `openspec-archive-change`        | архивация завершённой задачи                           |

## 17. Работа с Figma

- Для задач по дизайну интерфейса используй MCP Figwright [v0.8.1](https://github.com/awdr74100/figwright/releases/tag/v0.8.1) и проверь соединение командой `ping`.
- Если MCP-сервер или плагин не установлен либо не подключается, помоги пользователю установить и подключить Figwright.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
