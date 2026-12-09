# Tasks

## 1. Общая оболочка

- [x] 1.1 Выделить `ContentPageLayout` из `ContentPage`: крошки, JSON-LD, единственный `h1`, слот `children`, вариант крупного заголовка.
- [x] 1.2 Перевести `ContentPage` на оболочку без изменения вида `/warranty`; обновить unit-тесты.

## 2. Страница «О компании»

- [x] 2.1 Добавить `src/views/about`: контент из макета `1787:202866` с вычиткой, композиция страницы и адаптивные стили.
- [x] 2.2 Перенести изображения в `public/images/about` с осмысленными именами, подключить `next/image` с `alt`.
- [x] 2.3 Добавить маршрут `src/app/about/page.tsx` с `title`, `description` и canonical.
- [x] 2.4 Добавить `/about` в `INDEXABLE_PAGES` для sitemap и llms.txt.

## 3. Тесты и документация

- [x] 3.1 Component-тесты оболочки и страницы: заголовки, крошки, контакты, сертификаты, JSON-LD.
- [x] 3.2 E2E: контент без JavaScript, sitemap, llms.txt, отсутствие горизонтальной прокрутки на 1920 / 768 / 375.
- [x] 3.3 Описать оболочку и страницу в `docs/02-design-system.md`.

## 4. Проверка

- [x] 4.1 Сверить страницу с макетом через Figwright на 1920 / 768 / 375.
- [x] 4.2 Выполнить `npm run verify`, `npm run test:e2e`, `npx openspec validate about-page --strict`.
- [ ] 4.3 Перечитать diff, открыть PR, перевести карточку #90 в `In review`, дождаться зелёного CI.

## Workflow follow-up

- После проверки перевести #90 в `Testing`, затем в `Done`; заархивировать change после merge.
