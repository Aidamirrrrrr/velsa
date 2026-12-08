# CLAUDE.md

Главный документ с правилами проекта — `AGENTS.md`. Перед началом любой задачи прочитай его полностью и следуй ему. Этот файл только напоминает ключевые требования и не заменяет `AGENTS.md`.

## Обязательно

- Работаем по задачам с доски: https://github.com/users/Aidamirrrrrr/projects/1/views/1?system_template=kanban
- Одна задача — одна спецификация OpenSpec, одна ветка, один PR.
- Ветки: `<type>/<issue>-<slug>`, коммиты — Conventional Commits на английском.
- Перед PR: `npm run lint`, `npm run specs:validate`, `npm run typecheck`, `npm test`, `npm run build`.
- Новое поведение покрывается тестами: Vitest, Testing Library, Playwright.
- Merge только через PR, после зелёного CI и self-review.
- Документация, README, спецификации и JSDoc — на русском языке.
- Эмодзи и смайлы в документации и спецификациях не используем.
- Архитектурные и важные решения фиксируем в `docs/`.
- SEO, LLM-оптимизация, безопасность, транзакции и защита от гонок обязательны для каждой задачи.

## Ссылки

- Правила: `AGENTS.md`
- Архитектура: `docs/architecture.md`
- Решения: `docs/decisions/`
- Спецификации: `openspec/specs/`
- Текущие изменения: `openspec/changes/`
