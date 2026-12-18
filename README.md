# Velsa

Интернет-магазин матрасов, топперов и подушек собственного производства. Репозиторий содержит основу проекта: каркас приложения, дизайн-систему в процессе разработки, слой данных и инженерные проверки.

- **Репозиторий:** https://github.com/Aidamirrrrrr/velsa
- **Доска задач:** https://github.com/users/Aidamirrrrrr/projects/1/views/1?system_template=kanban
- **Документация:** `docs/`
- **Спецификации:** `openspec/`

## Стек

| Слой                 | Технология                                 |
| -------------------- | ------------------------------------------ |
| Фреймворк            | Next.js 16, App Router, React 19           |
| Язык                 | TypeScript 6.0.3, strict                   |
| Стили                | CSS custom properties и компонентные стили |
| Серверное состояние  | RTK Query                                  |
| Клиентское состояние | Zustand                                    |
| База данных          | Prisma 7 + SQLite                          |
| Тесты                | Vitest, Testing Library, Playwright        |
| Качество             | ESLint, GitHub Actions                     |

## Требования

- Node.js 24+
- npm 11+

## Быстрый старт

```bash
git clone git@github.com:Aidamirrrrrr/velsa.git
cd velsa
npm ci
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run dev
```

Приложение откроется на http://localhost:3000.

## Структура

```
src/
  app/        # Next.js App Router, провайдеры, глобальные стили
  views/      # композиции страниц (FSD pages)
  widgets/    # крупные самостоятельные блоки
  features/   # пользовательские сценарии
  entities/   # бизнес-сущности
  shared/     # ui, api, lib, config, store
prisma/       # схема и миграции
openspec/     # спецификации и изменения
docs/         # архитектура, ADR, руководства
tests/e2e/    # Playwright
```

Подробнее — в `docs/architecture.md` и `AGENTS.md`.

## Скрипты

| Команда                      | Назначение                                               |
| ---------------------------- | -------------------------------------------------------- |
| `npm run dev`                | dev-сервер                                               |
| `npm run build`              | production-сборка                                        |
| `npm run start`              | запуск собранного приложения                             |
| `npm run format`             | форматирование исходников и Prisma schema                |
| `npm run format:check`       | проверка форматирования без изменений                    |
| `npm run format:prisma`      | форматирование Prisma schema                             |
| `npm run lint`               | ESLint                                                   |
| `npm run typecheck`          | типы Next.js + TypeScript                                |
| `npm test`                   | unit/component-тесты                                     |
| `npm run test:e2e`           | e2e-тесты Playwright                                     |
| `npm run audit:dependencies` | проверка точных версий и бюллетеней npm и GitHub Actions |
| `npm run lighthouse`         | Lighthouse CI                                            |
| `npm run verify`             | форматирование, lint, спецификации, типы, тесты и сборка |
| `npm run prisma:generate`    | генерация Prisma Client                                  |
| `npm run prisma:migrate`     | миграции базы                                            |
| `npm run prisma:studio`      | Prisma Studio                                            |
| `npm run specs:validate`     | проверка спецификаций OpenSpec                           |

Зависимости и overrides фиксируются точными версиями. Порядок обновления и проверки бюллетеней описан в [руководстве](docs/guides/dependencies.md).

Для исходников и документации используется Prettier. Перед commit запускайте `npm run format`; CI проверяет результат командой `npm run format:check`. Сгенерированные файлы, зависимости, Prisma migrations, сторонние skills и SVG-ассеты исключены через `.prettierignore`. Prisma schema форматируется штатной командой Prisma CLI.

Текстовые файлы используют переводы строк LF. `.gitattributes` выдаёт их в рабочую копию с LF независимо от `core.autocrlf`, поэтому на свежем клоне в Windows `npm run format:check` проходит без настройки git. Бинарные ассеты (шрифты, `favicon.ico`, изображения) помечены как `binary` и не преобразуются.

Если клон создан до появления `.gitattributes` и в нём остались файлы с CRLF, закоммитьте или уберите в stash свои изменения и пересоздайте рабочую копию из индекса:

```bash
git rm -r --cached --quiet .
git reset --quiet --hard
```

Важно: `git reset --hard` перезаписывает все отслеживаемые файлы, незакоммиченные правки в них будут потеряны. `git checkout-index --force --all` для этого не подходит: файлы, которые git считает актуальными, он не перезаписывает.

## База данных

Проект использует SQLite. Строка подключения задаётся в `.env`:

```env
DATABASE_URL="file:./prisma/dev.db"
```

Схема — `prisma/schema.prisma`. После изменения схемы:

```bash
npm run prisma:migrate -- --name <migration_name>
npm run prisma:generate
```

Клиент генерируется в `src/generated/prisma` и не коммитится.

## Разработка

1. Возьмите задачу с доски и переведите её в `In Progress`.
2. Создайте спецификацию через OpenSpec.
3. Создайте ветку `<type>/<issue>-<slug>`.
4. Реализуйте задачу и напишите тесты.
5. Проведите self-review, прогоните проверки.
6. Откройте PR в `main` и дождитесь зелёного CI.

Правила веток, коммитов, ревью и тестов описаны в `AGENTS.md`.
Краткая памятка для Claude Code — в `CLAUDE.md`.

## SEO и производительность

Проект ориентирован на серверный рендеринг, высокие показатели Lighthouse и поисковую оптимизацию, включая оптимизацию для LLM-ассистентов: структурированный контент, JSON-LD, `llms.txt`, стабильные URL и доступность без клиентского JavaScript.

## Документация

- `docs/README.md` — индекс документации.
- [Витрина: карта экранов, снимки реализации и проверка заказа](docs/guides/storefront-release.md).
- `docs/architecture.md` — архитектура и ключевые решения.
- `docs/decisions/` — ADR.
- `openspec/specs/` — живые требования.
- `openspec/changes/` — спецификации текущих задач.

## Лицензия

Проект приватный. Все права принадлежат владельцу репозитория.
