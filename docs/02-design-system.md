# Дизайн-система Velsa

Источник токенов и базовых компонентов — страница `kit` Figma, подключённая через Figwright MCP v0.8.1. Значения ниже выгружены из локальных стилей Figma; визуальные варианты компонентов следует сверять с соответствующими наборами компонентов.

## Подключение

Токены находятся в `src/shared/ui/tokens.css` в виде CSS custom properties и подключаются из `src/app/globals.css`. Проект не использует Tailwind CSS. Variable-шрифты Inter и Onest самохостятся через `next/font/local`; лицензии OFL сохранены рядом с файлами в `public/fonts/`. Основной интерфейс использует Onest, типографические стили Figma сохраняют указанное в макете семейство.

Семантические алиасы приложения:

| Алиас                   | Исходный токен              |
| ----------------------- | --------------------------- |
| `--color-primary`       | `--color-primary-main-500`  |
| `--color-primary-hover` | `--color-primary-main-300`  |
| `--color-surface`       | `--color-shades-main-white` |
| `--color-ink`           | `--color-neutral-main-800`  |
| `--color-muted`         | `--color-neutral-main-500`  |
| `--color-line`          | `--color-neutral-main-100`  |

## Именование классов

Все CSS-классы именуются по BEM: `block__element--modifier`, только kebab-case. CamelCase в именах классов не используется.

| Область                 | Префикс                           | Пример                                  |
| ----------------------- | --------------------------------- | --------------------------------------- |
| Общий UI-кит            | `ui-`                             | `ui-field__message--error`              |
| Глобальные стили `app/` | `app-`                            | `app-skip-link`                         |
| Утилиты                 | `u-`                              | `u-visually-hidden`                     |
| CSS-модуль компонента   | блок — имя компонента или виджета | `header__top-bar`, `footer__legal-link` |

Правила:

- В CSS-модуле блок повторяет имя компонента или виджета, а не файла: `header.module.css` содержит `.header__top-bar`.
- В TSX классы с `__` и `--` читаются через скобочную запись: `styles["header__top-bar"]`.
- Селекторы строим от одного класса. Вложенность допустима только для тега внутри элемента (`svg`, `a`) и для элемента внутри модификатора.
- Новые глобальные классы вне префиксов `ui-`, `app-` и `u-` не добавляем; стили компонентов живут в CSS-модулях рядом с компонентом.

## Логотип

`src/shared/ui/logo/Logo.tsx` — inline SVG из Figma-кита с `viewBox="0 0 150 38"`. Логотип одноцветный: цвет берётся из `currentColor`, поэтому в шапке он красный (`--color-primary-main-500`), в футере — белый (`--color-shades-main-white`). Без пропа `label` логотип декоративен и скрыт от озвучки; доступное имя ссылки на главную задаётся через `aria-label`.

Для вкладки браузера используется круглый знак из правой части красного логотипа: в Figma на странице `kit` это вектор `1413:32297` фрейма `Velsa_logo 1` (`1413:32295`). Внутри контура фон белый, чтобы знак читался на тёмных вкладках, снаружи — прозрачный. `src/app/favicon.ico` содержит версии 16×16, 32×32 и 48×48. App Router сам добавляет ссылку в метаданные; отдельная запись в реестре иконок не нужна.

## Оболочка сайта

Шапка `src/widgets/header` и футер `src/widgets/footer` подключены в `src/app/layout.tsx` и отображаются на всех страницах. Границы адаптива:

| Ширина           | Шапка                                                    | Футер                                     |
| ---------------- | -------------------------------------------------------- | ----------------------------------------- |
| 1024 px и больше | верхняя полоса, каталог, поиск, избранное, корзина, вход | четыре колонки разделов и контактный блок |
| меньше 1024 px   | компактная шапка, навигация в диалоге `Modal`            | аккордеоны разделов и мобильные соцсети   |

Контейнер оболочки: 1920 px — отступ 75 px, 1024–1919 px — 40 px, меньше 768 px — 16 px. Skip-link `app-skip-link` ведёт к `<main id="main" tabIndex={-1}>` в корневом лейауте.

## Цветовые стили

В Figma найдено 83 paint-стиля. Каждый стиль представлен отдельной CSS custom property.

| Стиль Figma                           | Токен                                           | Значение |
| ------------------------------------- | ----------------------------------------------- | -------- |
| Neutral/Main_50                       | `--color-neutral-main-50`                       | #F6F6F6  |
| Neutral/Main_100                      | `--color-neutral-main-100`                      | #E6E6E6  |
| Neutral/Main_200                      | `--color-neutral-main-200`                      | #CFCFCF  |
| Neutral/Main_300                      | `--color-neutral-main-300`                      | #BDBDBD  |
| Neutral/Main_400                      | `--color-neutral-main-400`                      | #8C8B8B  |
| Neutral/Main_500                      | `--color-neutral-main-500`                      | #747474  |
| Neutral/Main_600                      | `--color-neutral-main-600`                      | #404040  |
| Neutral/Main_700                      | `--color-neutral-main-700`                      | #252525  |
| Neutral/Main_800                      | `--color-neutral-main-800`                      | #1A1A1A  |
| Neutral/Main_900                      | `--color-neutral-main-900`                      | #080808  |
| Primary/Main_50                       | `--color-primary-main-50`                       | #FF8D8D  |
| Primary/Main_300                      | `--color-primary-main-300`                      | #DA0000  |
| Primary/Main_500                      | `--color-primary-main-500`                      | #AE0000  |
| Primary/Main_700                      | `--color-primary-main-700`                      | #810000  |
| Primary/Main_900                      | `--color-primary-main-900`                      | #710000  |
| Secondary/Main_50                     | `--color-secondary-main-50`                     | #EEFAFF  |
| Secondary/Main_300                    | `--color-secondary-main-300`                    | #D8F3FF  |
| Secondary/Main_500                    | `--color-secondary-main-500`                    | #BEEBFF  |
| Secondary/Main_700                    | `--color-secondary-main-700`                    | #8CDBFE  |
| Secondary/Main_900                    | `--color-secondary-main-900`                    | #55CBFF  |
| Shades/Main White                     | `--color-shades-main-white`                     | #FFFFFF  |
| Shades/Main Black                     | `--color-shades-main-black`                     | #000000  |
| Button/Disabled_BG                    | `--color-button-disabled-bg`                    | #E6E6E6  |
| Button/Disabled_text-icon             | `--color-button-disabled-text-icon`             | #BDBDBD  |
| Button/Primary/Default_BG             | `--color-button-primary-default-bg`             | #AE0000  |
| Button/Primary/Default_Text-icon      | `--color-button-primary-default-text-icon`      | #FFFFFF  |
| Button/Primary/Hover_BG               | `--color-button-primary-hover-bg`               | #710000  |
| Button/Primary/Hover_Text-icon        | `--color-button-primary-hover-text-icon`        | #FFFFFF  |
| Button/Primary/Click_BG               | `--color-button-primary-click-bg`               | #AE0000  |
| Button/Primary/Click_text-icon        | `--color-button-primary-click-text-icon`        | #FFFFFF  |
| Button/Primary/Active_BG              | `--color-button-primary-active-bg`              | #710000  |
| Button/Primary/Active_text-icon       | `--color-button-primary-active-text-icon`       | #FFFFFF  |
| Button/Secondary/Default_BG           | `--color-button-secondary-default-bg`           | #FFFFFF  |
| Button/Secondary/Default_text-icon    | `--color-button-secondary-default-text-icon`    | #525151  |
| Button/Secondary/Default_stroke       | `--color-button-secondary-default-stroke`       | #BDBDBD  |
| Button/Secondary/Hover_BG             | `--color-button-secondary-hover-bg`             | #AE0000  |
| Button/Secondary/Hover_text-icon      | `--color-button-secondary-hover-text-icon`      | #FFFFFF  |
| Button/Secondary/Hover_stroke         | `--color-button-secondary-hover-stroke`         | #AE0000  |
| Button/Secondary/Click_BG             | `--color-button-secondary-click-bg`             | #810000  |
| Button/Secondary/Click_stroke         | `--color-button-secondary-click-stroke`         | #810000  |
| Button/Secondary/Click_text-icon      | `--color-button-secondary-click-text-icon`      | #FFFFFF  |
| Button/Secondary/Active_BG            | `--color-button-secondary-active-bg`            | #AE0000  |
| Button/Secondary/Active_text-icon     | `--color-button-secondary-active-text-icon`     | #FFFFFF  |
| Button/Secondary/Active_stroke        | `--color-button-secondary-active-stroke`        | #AE0000  |
| Button/Tertiary/Default_BG            | `--color-button-tertiary-default-bg`            | #404040  |
| Button/Tertiary/Default_text-icon     | `--color-button-tertiary-default-text-icon`     | #FFFFFF  |
| Button/Tertiary/Hover_BG              | `--color-button-tertiary-hover-bg`              | #080808  |
| Button/Tertiary/Hover_text-icon       | `--color-button-tertiary-hover-text-icon`       | #FFFFFF  |
| Button/Tertiary/Hover_stroke          | `--color-button-tertiary-hover-stroke`          | #080808  |
| Button/Tertiary/Click_BG              | `--color-button-tertiary-click-bg`              | #F6F6F6  |
| Button/Tertiary/Click_text-icon       | `--color-button-tertiary-click-text-icon`       | #191919  |
| Button/Tertiary/Click_stroke          | `--color-button-tertiary-click-stroke`          | #191919  |
| Button/Tertiary/Active_text_icon      | `--color-button-tertiary-active-text-icon`      | #FFFFFF  |
| Button/Tertiary/Active_BG             | `--color-button-tertiary-active-bg`             | #080808  |
| Button/Tertiary/Active_stroke         | `--color-button-tertiary-active-stroke`         | #080808  |
| Button/Tertiary/Default_stroke        | `--color-button-tertiary-default-stroke`        | #404040  |
| Button/Teriary-Icon/Hover_BG          | `--color-button-teriary-icon-hover-bg`          | #525151  |
| Button/Teriary-Icon/Hover_BG          | `--color-button-teriary-icon-hover-bg`          | #E3000B  |
| Button/Teriary-Icon/Default_text-icon | `--color-button-teriary-icon-default-text-icon` | #FFFFFF  |
| Button/Teriary-Icon/Hover_text-icon   | `--color-button-teriary-icon-hover-text-icon`   | #FFFFFF  |
| Button/Teriary-Icon/Clickr_BG         | `--color-button-teriary-icon-clickr-bg`         | #525151  |
| Button/Teriary-Icon/Hover_BGtext-icon | `--color-button-teriary-icon-hover-bgtext-icon` | #FFFFFF  |
| Button/Teriary-Icon/Active_stroke     | `--color-button-teriary-icon-active-stroke`     | #E3000B  |
| Button/Teriary-Icon/Active_text-icon  | `--color-button-teriary-icon-active-text-icon`  | #E3000B  |
| Button/Teriary-Icon/Active_BG         | `--color-button-teriary-icon-active-bg`         | #FFFFFF  |
| Link/Primary/Default                  | `--color-link-primary-default`                  | #1A1A1A  |
| Link/Primary/Hover                    | `--color-link-primary-hover`                    | #E3000B  |
| Link/Primary/Click                    | `--color-link-primary-click`                    | #8C0E12  |
| Link/Primary/Active                   | `--color-link-primary-active`                   | #E3000B  |
| Link/Secondary/Default                | `--color-link-secondary-default`                | #1A1A1A  |
| Link/Secondary/Hover                  | `--color-link-secondary-hover`                  | #191919  |
| Link/Secondary/Click                  | `--color-link-secondary-click`                  | #080808  |
| Link/Secondary/Active                 | `--color-link-secondary-active`                 | #080808  |
| Warning/Main_50                       | `--color-warning-main-50`                       | #FFF7D6  |
| Warning/Main_300                      | `--color-warning-main-300`                      | #FFD54B  |
| Warning/Main_500                      | `--color-warning-main-500`                      | #FFA308  |
| Warning/Main_700                      | `--color-warning-main-700`                      | #D35F08  |
| Warning/Main_900                      | `--color-warning-main-900`                      | #993700  |
| Error/Main_50                         | `--color-error-main-50`                         | #FEF2F2  |
| Error/Main_300                        | `--color-error-main-300`                        | #F68989  |
| Error/Main_500                        | `--color-error-main-500`                        | #EF4444  |
| Error/Main_700                        | `--color-error-main-700`                        | #B91C1C  |
| Error/Main_900                        | `--color-error-main-900`                        | #7F1D1D  |

## Типографика

В Figma найдено 61 text-стилей. Для каждого токена записаны размер, высота строки, насыщенность, трекинг и семейство шрифта. Высота строки и трекинг передаются в исходных единицах Figma.

| Стиль Figma                | Токен                               | Шрифт и насыщенность | Размер / высота строки      | Трекинг |
| -------------------------- | ----------------------------------- | -------------------- | --------------------------- | ------- |
| Heading/H1_SemiBold        | `--text-heading-h1-semibold`        | Inter 600            | 64px / 120%                 | 0%      |
| Heading/H1_Medium          | `--text-heading-h1-medium`          | Inter 500            | 64px / 110%                 | 1%      |
| Heading/H1_Regular         | `--text-heading-h1-regular`         | Inter 400            | 64px / 100%                 | 1%      |
| Heading/H2_SemiBold        | `--text-heading-h2-semibold`        | Inter 600            | 52px / 110%                 | 1%      |
| Heading/H2_Medium          | `--text-heading-h2-medium`          | Inter 500            | 48px / 120%                 | 2%      |
| Heading/H2_Regular         | `--text-heading-h2-regular`         | Inter 400            | 48px / 110%                 | 1%      |
| Heading/H3_SemiBold        | `--text-heading-h3-semibold`        | Inter 600            | 40px / 110%                 | 1%      |
| Heading/H3_Medium          | `--text-heading-h3-medium`          | Inter 500            | 40px / 110%                 | 1%      |
| Heading/H3_Regular         | `--text-heading-h3-regular`         | Inter 400            | 40px / 120%                 | 2%      |
| Heading/H4_SemiBold        | `--text-heading-h4-semibold`        | Inter 600            | 36px / 110%                 | 1%      |
| Heading/H4_Medium          | `--text-heading-h4-medium`          | Inter 500            | 36px / 110%                 | 1%      |
| Heading/H4_Regular         | `--text-heading-h4-regular`         | Inter 400            | 36px / 110%                 | 1%      |
| Heading/H5_SemiBold        | `--text-heading-h5-semibold`        | Inter 600            | 32px / 120%                 | 1%      |
| Heading/H5_Medium          | `--text-heading-h5-medium`          | Inter 500            | 32px / 110%                 | 1%      |
| Heading/H5_Regular         | `--text-heading-h5-regular`         | Inter 400            | 32px / 110%                 | 1%      |
| Heading/H6_SemiBold        | `--text-heading-h6-semibold`        | Inter 600            | 28px / 130%                 | 1%      |
| Heading/H6_Medium          | `--text-heading-h6-medium`          | Inter 500            | 28px / 130%                 | 1%      |
| Heading/H6_Regular         | `--text-heading-h6-regular`         | Inter 400            | 28px / 130%                 | 1%      |
| Heading/H7_Semibold        | `--text-heading-h7-semibold`        | Inter 600            | 24px / 120%                 | 1%      |
| Heading/H7_Medium          | `--text-heading-h7-medium`          | Inter 500            | 24px / 140%                 | 1%      |
| Heading/H7_Regular         | `--text-heading-h7-regular`         | Inter 400            | 24px / 120%                 | 1%      |
| Heading/H8_SemiBold        | `--text-heading-h8-semibold`        | Inter 600            | 20px / 130%                 | 1%      |
| Heading/H8_Medium          | `--text-heading-h8-medium`          | Inter 500            | 20px / 140%                 | 1%      |
| Heading/H8_Regular         | `--text-heading-h8-regular`         | Inter 400            | 20px / 130%                 | 1%      |
| Paragraph/P1_SemiBold      | `--text-paragraph-p1-semibold`      | Inter 600            | 18px / 130%                 | 0%      |
| Paragraph/P1_Medium        | `--text-paragraph-p1-medium`        | Inter 500            | 18px / 140%                 | 2%      |
| Paragraph/P1_Regular       | `--text-paragraph-p1-regular`       | Inter 400            | 18px / 140%                 | 1%      |
| Paragraph/P2_Semibold      | `--text-paragraph-p2-semibold`      | Inter 600            | 16px / 150%                 | 1%      |
| Paragraph/P2_Medium        | `--text-paragraph-p2-medium`        | Inter 500            | 16px / 150%                 | 1%      |
| Paragraph/P2_Regular       | `--text-paragraph-p2-regular`       | Inter 400            | 16px / 150%                 | 1%      |
| Paragraph/P2_Regular-info  | `--text-paragraph-p2-regular-info`  | Inter 400            | 16px / 100%                 | 1%      |
| Paragraph/P3_SemiBold      | `--text-paragraph-p3-semibold`      | Inter 600            | 14px / 140%                 | 1%      |
| Paragraph/P3_Medium        | `--text-paragraph-p3-medium`        | Inter 500            | 14px / 140%                 | 1%      |
| Paragraph/P3_Regular       | `--text-paragraph-p3-regular`       | Inter 400            | 14px / 140%                 | 2%      |
| Caption/Regular            | `--text-caption-regular`            | Inter 400            | 12px / 19.200000762939453px | 0%      |
| Caption/SemiBold           | `--text-caption-semibold`           | Inter 600            | 12px / 19.200000762939453px | 0%      |
| Caption/SemiBold_cap       | `--text-caption-semibold-cap`       | Inter 600            | 12px / 19.200000762939453px | 4%      |
| Footer/Regular             | `--text-footer-regular`             | Inter 400            | 10px / 120%                 | 0%      |
| Footer/SemiBold            | `--text-footer-semibold`            | Inter 600            | 10px / 18px                 | 0%      |
| Footer/SemiBold_cap        | `--text-footer-semibold-cap`        | Inter 700            | 10px / 18px                 | 4%      |
| Fields/Text_Placeholder    | `--text-fields-text-placeholder`    | Inter 400            | 14px / 24px                 | 1%      |
| Fields/Text_Title          | `--text-fields-text-title`          | Inter 400            | 12px / 22px                 | 1%      |
| Fields/Text_Description    | `--text-fields-text-description`    | Inter 400            | 12px / 16px                 | 1%      |
| Button/Large_SemiBold      | `--text-button-large-semibold`      | Inter 600            | 18px / 110%                 | 0%      |
| Button/Large_Regular       | `--text-button-large-regular`       | Inter 400            | 18px / 110%                 | 0%      |
| Button/Normal_SemiBold     | `--text-button-normal-semibold`     | Inter 600            | 16px / 110%                 | 1%      |
| Button/Medium_SemiBold     | `--text-button-medium-semibold`     | Inter 600            | 14px / 115%                 | 1%      |
| Button/Small_SemiBold      | `--text-button-small-semibold`      | Inter 600            | 12px / 115%                 | 0%      |
| Button/ExtraSmall_SemiBold | `--text-button-extrasmall-semibold` | Inter 600            | 12px / 110%                 | 0%      |
| Button/Normal_rEGULAR      | `--text-button-normal-regular`      | Inter 400            | 16px / 110%                 | 1%      |
| Button/Medium_Medium       | `--text-button-medium-medium`       | Inter 500            | 14px / 115%                 | 1%      |
| Button/Small_Medium        | `--text-button-small-medium`        | Inter 500            | 12px / 115%                 | 0%      |
| Button/ExtraSmall_Medium   | `--text-button-extrasmall-medium`   | Inter 500            | 12px / 115%                 | 0%      |
| Link/Large_Medium          | `--text-link-large-medium`          | Inter 500            | 20px / 110%                 | 0%      |
| Link/Normal_Medium         | `--text-link-normal-medium`         | Inter 500            | 18px / 120%                 | 0%      |
| Link/Medium_Semibold       | `--text-link-medium-semibold`       | Inter 600            | 16px / 120%                 | 0%      |
| Link/Small_Regular         | `--text-link-small-regular`         | Inter 400            | 14px / 120%                 | 0%      |
| Link/Large_SemiBold        | `--text-link-large-semibold`        | Onest 600            | 20px / 24px                 | 1%      |
| Link/Normal_SemiBold       | `--text-link-normal-semibold`       | Onest 600            | 18px / 24px                 | 1%      |
| Link/Medium_SemiBold       | `--text-link-medium-semibold`       | Onest 600            | 16px / 22px                 | 1%      |
| Link/Small_Semibold        | `--text-link-small-semibold`        | Onest 600            | 14px / 16px                 | 1%      |

## Базовые компоненты

На странице kit обнаружено 38 наборов компонентов (COMPONENT_SET). Сложные составные блоки страницы относятся к задаче #31; карточка товара `Supercomponent_card` реализована отдельно в задаче #76.

| Набор компонентов             | Figma node   |
| ----------------------------- | ------------ |
| Link                          | `25:1815`    |
| Tag                           | `25:3424`    |
| Bredcrumbs_point              | `25:3396`    |
| Breadcrumbs_elements          | `25:3401`    |
| Tab                           | `25:3454`    |
| Toggle                        | `25:3505`    |
| Controls                      | `25:3514`    |
| Checkbox                      | `25:3537`    |
| Radiobutton                   | `25:3548`    |
| Select elements               | `25:3578`    |
| Component 13                  | `751:47094`  |
| Atom                          | `25:3677`    |
| Fields                        | `25:3691`    |
| Icon                          | `25:4130`    |
| Button                        | `25:4788`    |
| UserActions_wrapper           | `25:5845`    |
| Scroll_arrow                  | `25:5856`    |
| button_link                   | `25:5867`    |
| Frame 204-2                   | `497:17293`  |
| Supercomponent_card           | `178:7383`   |
| ButtonTab                     | `497:16836`  |
| hit                           | `1297:24873` |
| new                           | `1297:25569` |
| matrases                      | `793:10630`  |
| toperr                        | `1370:32941` |
| swiper-wrapper                | `340:53708`  |
| Modal windows                 | `1152:83177` |
| detail-info                   | `402:12022`  |
| Pagination_component          | `25:6489`    |
| Scroll_arrow_circle           | `25:6508`    |
| Pagination                    | `25:6522`    |
| Button_Menu                   | `25:6827`    |
| Footer                        | `1413:25921` |
| header__top                   | `1413:30549` |
| header__main                  | `1417:32496` |
| Footer_sm                     | `1761:93919` |
| Burger drop-down menu_normal  | `1865:60404` |
| Burger drop-down menu_small_1 | `1869:63066` |

## Шаблон текстовой страницы

Виджет `src/widgets/content-page` собирает информационные страницы по общему шаблону. `ContentPageLayout` — оболочка с хлебными крошками «Главная / Страница» (общий `Breadcrumbs`), JSON-LD `BreadcrumbList`, единственным `h1` и слотом `children`; вариант `headingSize="hero"` включает крупный заголовок H2 52 на 1920 px, H3 40 на 1440–1024 px, H4 36 на 768 px и P1 SemiBold 18 на 375 px. Контейнер шаблона: отступ 75 px на 1920, 72 px на 1440, 44 px на 1024, 36 px на 768 и 16 px на 375; нижний отступ 110 / 96 / 88 / 76 / 48 px соответственно. `ContentPage` добавляет к оболочке разделы `{ title, blocks }`, где блок — абзац (`paragraph`) или маркированный список (`list`). Типографика обычных страниц: `h1` H4 36 / H5 32 / H8 20, `h2` H8 20 / P1 18 / P2 16, текст P2 16 / P2 16 / P3 14 на 1920 / 768 / 375.

Страница «О компании» (`src/views/about`) использует оболочку напрямую: вступление с фотографией, подтверждение качества с раскрывающейся подсказкой о сертификатах, постер видео и карточки видеообзоров, карта-заглушка, адрес, режим работы и контакты отделов. На 1440 и шире вступление и медиа идут в две колонки, на 1024 и ниже — в одну, фото стоит над текстом. На 1366, 1024 и 768 карточки видео идут строкой под постером, на 375 — горизонтальной прокруткой внутри блока. Контакты остаются строкой на 1024 и 1366 и перестраиваются в колонку на 768 и 375. Новую страницу на шаблоне добавляют в реестр `INDEXABLE_PAGES`.

## Иконки

В наборе Icon найден 271 именованный glyph-компонент. Отдельный реестр содержит slug-имя, исходное имя Figma и путь к экспортированному SVG. В Figma заданы варианты размера 16, 24, 32 и 48 px; API также поддерживает 12 px для компактной карточки товара.

## Базовый API

## Компоненты общего UI-слоя

Все компоненты экспортируются из `src/shared/ui/index.ts`. Имена пропсов соответствуют React API; цвета и состояния задаются CSS через токены из Figma.

| Компонент                     | API и состояния                                                                                                                                             | Доступность                                                                                                                                |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`                      | `variant: primary/secondary/tertiary`, `size: small/normal/large` (32/48/56 px), `iconLeft`, `iconRight`, `iconOnly`; принимает стандартные атрибуты кнопки | Нативная кнопка, поддерживает `disabled`, фокус и пользовательское имя для icon-only                                                       |
| `Link`                        | `href`, `variant: primary/secondary`, `size: small/medium/normal/large`, `iconLeft`, `iconRight`                                                            | Ссылка Next.js с нативной клавиатурной навигацией                                                                                          |
| `TextField`                   | `label`, `description`, `error`, `success`, `loading`, `leadingIcon`, `trailingIcon` и атрибуты input                                                       | label, описание, ошибка и загрузка связаны с контролом через ARIA                                                                          |
| `TextArea`                    | `label`, `description`, `error`, `success`, `loading` и атрибуты textarea                                                                                   | Доступное имя и сообщения состояния программно связаны с полем                                                                             |
| `Select`                      | `label`, `options`, `placeholder`, `description`, `error`, `success`, `loading`                                                                             | Нативный select с доступным именем и сообщениями                                                                                           |
| `Checkbox`, `Radio`, `Toggle` | `label`, `error`, нативные input-пропсы; radio принимает стандартный `name` группы                                                                          | Нативное управление с клавиатуры; toggle сообщает роль switch                                                                              |
| `Navigation`                  | `label`, `items: { href, label, current? }[]`                                                                                                               | nav с доступным именем; текущая ссылка имеет `aria-current=page`                                                                           |
| `Breadcrumbs`                 | `items: { href, label }[]`, `label`, `className`                                                                                                            | nav со списком; последний элемент помечен `aria-current=page`                                                                              |
| `Pagination`                  | `page`, `pageCount`, `onPageChange`, `label`                                                                                                                | Именованная nav, текущая страница и недоступные границы размечены                                                                          |
| `PaginationLinks`             | `page`, `pageCount`, `getHref`, `label`                                                                                                                     | Серверные ссылки на страницы, `aria-current=page`, многоточия на длинной выдаче                                                            |
| `Dropdown`                    | `label`, `children`                                                                                                                                         | Нативный `details/summary`, раскрывается клавиатурой                                                                                       |
| `Modal`                       | `open`, `title`, `onClose`, `children`, `closeLabel`                                                                                                        | Dialog с управлением Escape, возвратом фокуса и циклическим Tab                                                                            |
| `Tabs`                        | `items: { value, label, content, disabled? }[]`, `value`/`onValueChange` (управляемый режим), `defaultValue`, `aria-label`                                  | `tablist`, `tab`, `tabpanel` связаны через `aria-controls`; стрелки, Home, End, roving tabindex; текст скрытых панелей остаётся в разметке |
| `Accordion`                   | `items: { id, title, content, defaultOpen? }[]`, `exclusiveName` (режим одного раздела)                                                                     | Нативные `details/summary`, работает без JavaScript; содержимое всех разделов в разметке                                                   |
| `Tag`                         | `children`, `size: normal/small` (36/28 px), `href`, `pressed`/`onPress`, `onRemove`, `label`, `disabled`                                                   | Ссылка, `aria-pressed`, кнопка «Удалить: метка»; недоступный тег помечен `aria-disabled`                                                   |
| `Icon`                        | `name`, `size: 12/16/24/32/48`, необязательные `label` и `className`                                                                                        | CSS-маска с `currentColor`: цвет наследуется от элемента; `label` добавляет доступное имя                                                  |

### Витрина составных компонентов

На панели разработки `/component-guide` доступны вкладки, аккордеон с рабочими ссылками без JavaScript, варианты тегов и общая галерея. Переключение, удаление и восстановление тега меняют только состояние демонстрации. Страница не открывается в production. В списке вкладок Tab приводит на выбранную вкладку, следующий Tab переводит фокус в начало видимой панели. Стрелки перемещаются от вкладки в фокусе, даже если управляемый выбор ещё не обновился.

`ImageGallery` из `@/shared/ui` принимает список `{ src, alt }` в порядке показа. Один и тот же компонент используется в карточке товара и в примере гайда. Для одного изображения нет пустой навигации; для нескольких вариантов используются точки до 768 px, миниатюры под фото от 768 px и слева от 1440 px. Enter и пробел меняют кадр, не переводя фокус с кнопки. Место под главный кадр зарезервировано до загрузки, при смене фото размеры сохраняются. Необязательный `className` позволяет владельцу страницы настроить размеры своего размещения. На 768–1023 px многокадровая галерея карточки имеет отступы 36 px и пропорцию основного кадра 696:470; пример в гайде сохраняет обычную геометрию.

### Карточка товара

`ProductCard` находится в `src/entities/product` и экспортируется через публичный API слайса. Компонент повторяет набор `Supercomponent_card` на странице `kit` в Figma (узел `178:7383`) и поддерживает варианты `normal` и `small`.

Проп `product` содержит идентификатор, ссылку, название, изображение, характеристики, варианты размера и числовую цену в рублях; описание и метки необязательны. Цена форматируется для русской локали. Для компактной карточки можно передать `compactName`. Уровень заголовка настраивается пропом `headingLevel` (по умолчанию `h3`). Проп `priority` включает eager-загрузку и высокий приоритет изображения для карточки, которая содержит LCP-элемент; по умолчанию изображение загружается лениво. Размер контролируется через `selectedSize` и `onSizeChange` либо `defaultSize`; изменения избранного и добавление в корзину передаются через `onFavoriteToggle` и `onAddToCart`. Изображение имеет альтернативный текст, название-ссылка является заголовком, а кнопки и выбор размера доступны с клавиатуры.

```tsx
import { ProductCard } from "@/entities/product";

<ProductCard
    product={product}
    onFavoriteToggle={handleFavoriteToggle}
    onAddToCart={handleAddToCart}
/>;
```

Базовые параметры проверяются на мобильной ширине 375 px: кнопки сохраняют область нажатия, пагинация может переноситься, модальное окно ограничивает ширину и высоту viewport.

### Навигация каталога

`Breadcrumbs` и `PaginationLinks` живут в `src/shared/ui` и используются страницей категории. Оба компонента рендерятся на сервере: пагинация — обычные ссылки, поэтому страницы доступны поисковикам и работают без JavaScript.

- `Breadcrumbs` принимает `items` с `href` и `label`; последний элемент получает `aria-current="page"` и не дублирует роль ссылки для скринридера.
- `PaginationLinks` принимает `page`, `pageCount` и функцию `getHref`; при одной странице компонент не рендерится, а на длинной выдаче оставляет первую, последнюю и соседние страницы.
- Стили пагинации — общий класс `ui-pagination` в `src/shared/ui/components.css`; минимальная область нажатия 44×44 px, текущая страница выделена цветом `--color-primary`.

`Icon` не содержит собственного цвета: SVG-файл служит маской, а `background-color` берётся из `currentColor`. Поэтому в шапке, футере и кнопках достаточно задать `color` на самой иконке или её контейнере. Не задавайте цвет через `filter` и не дублируйте белые копии SVG.

## Каталог иконок

Ниже перечислен 271 исходный глиф. Имя после стрелки используется как значение пропа `Icon.name`; файлы находятся в `public/icons/`.

| Имя Figma                              | `Icon.name`                     | Node        |
| -------------------------------------- | ------------------------------- | ----------- |
| Icon / Social / pinterest              | `social-pinterest`              | `25:4142`   |
| Icon / Social / vk                     | `social-vk`                     | `25:4144`   |
| Icon / Social / tg                     | `social-tg`                     | `25:4146`   |
| Icon / Social / max                    | `social-max`                    | `25:4148`   |
| Icon / Social / ya_dz                  | `social-ya-dz`                  | `25:4152`   |
| Icon / Arrow / chevron down            | `arrow-chevron-down`            | `25:4154`   |
| Icon / Arrow / chevron right_2         | `arrow-chevron-right-2`         | `25:4156`   |
| Icon / Arrow / chevron up              | `arrow-chevron-up`              | `25:4158`   |
| Icon / Arrow / left                    | `arrow-left`                    | `25:4160`   |
| Icon / Arrow / up_down                 | `arrow-up-down`                 | `25:4162`   |
| Icon / Arrow / up_down-2               | `arrow-up-down-2`               | `115:4224`  |
| Icon / Arrow / up_down-3               | `arrow-up-down-3`               | `124:4319`  |
| Icon / Arrow / right                   | `arrow-right`                   | `25:4164`   |
| Icon / Arrow / up right                | `arrow-up-right-25-4166`        | `25:4166`   |
| Icon / Arrow / down right down left    | `arrow-down-right-down-left`    | `25:4168`   |
| Icon / Arrow / down right              | `arrow-down-right-25-4170`      | `25:4170`   |
| Icon / Arrow / down                    | `arrow-down`                    | `25:4172`   |
| Icon / Arrow / up left                 | `arrow-up-left-25-4174`         | `25:4174`   |
| Icon / Arrow / up                      | `arrow-up`                      | `25:4176`   |
| Icon / Arrow / other minimize 2        | `arrow-other-minimize-2`        | `25:4178`   |
| Icon / Arrow / other maximize 2        | `arrow-other-maximize-2`        | `25:4180`   |
| Icon / Arrow / down left               | `arrow-down-left`               | `25:4182`   |
| Icon / Arrow / down right              | `arrow-down-right-25-4184`      | `25:4184`   |
| Icon / Arrow / left down               | `arrow-left-down`               | `25:4186`   |
| Icon / Arrow / left up                 | `arrow-left-up`                 | `25:4188`   |
| Icon / Arrow / right down              | `arrow-right-down`              | `25:4190`   |
| Icon / Arrow / right up                | `arrow-right-up`                | `25:4192`   |
| Icon / Arrow / up left                 | `arrow-up-left-25-4194`         | `25:4194`   |
| Icon / Arrow / up right                | `arrow-up-right-25-4196`        | `25:4196`   |
| Icon / Arrow / double down             | `arrow-double-down`             | `25:4198`   |
| Icon / Arrow / double left             | `arrow-double-left`             | `25:4200`   |
| Icon / Arrow / double right            | `arrow-double-right`            | `25:4202`   |
| Icon / Other / kg                      | `other-kg`                      | `115:4272`  |
| Icon / Other / kg-2                    | `other-kg-2`                    | `124:4335`  |
| Icon / Arrow / double up               | `arrow-double-up`               | `25:4204`   |
| Icon / Arrow / sort                    | `arrow-sort`                    | `25:4206`   |
| Icon / Arrow / arrows in circle down   | `arrow-arrows-in-circle-down`   | `25:4208`   |
| Icon / Arrow / arrows in circle left   | `arrow-arrows-in-circle-left`   | `25:4210`   |
| Icon / Arrow / arrows in circle right  | `arrow-arrows-in-circle-right`  | `25:4212`   |
| Icon / Arrow / arrows in circle up     | `arrow-arrows-in-circle-up`     | `25:4214`   |
| Icon / Arrow / log in                  | `arrow-log-in`                  | `25:4216`   |
| Icon / Arrow / log out                 | `arrow-log-out`                 | `25:4218`   |
| Icon / Arrow / maximize                | `arrow-maximize`                | `25:4220`   |
| Icon / Arrow / razmer                  | `arrow-razmer`                  | `161:5676`  |
| Icon / Arrow / minimize                | `arrow-minimize`                | `25:4222`   |
| Icon / Arrow / move                    | `arrow-move`                    | `25:4224`   |
| Icon / Arrow / rotation left           | `arrow-rotation-left`           | `25:4226`   |
| Icon / Arrow / chevron left            | `arrow-chevron-left`            | `25:4230`   |
| Icon / Arrow / rotation right          | `arrow-rotation-right`          | `25:4228`   |
| Icon / Arrow / trending down           | `arrow-trending-down`           | `25:4232`   |
| Icon / Arrow / trending up             | `arrow-trending-up`             | `25:4234`   |
| Icon / Player / action play            | `player-action-play`            | `25:4250`   |
| Icon / Player / headphones             | `player-headphones`             | `25:4252`   |
| Icon / Player / refresh left           | `player-refresh-left`           | `25:4254`   |
| Icon / Player / refresh right          | `player-refresh-right`          | `25:4256`   |
| Icon / Player / repeat                 | `player-repeat`                 | `25:4258`   |
| Icon / Player / shuffle                | `player-shuffle`                | `25:4260`   |
| Icon / Player / right                  | `player-right`                  | `25:4262`   |
| Icon / Player / pause-2                | `player-pause-2`                | `25:4264`   |
| Icon / Player / pause                  | `player-pause`                  | `25:4266`   |
| Icon / Player / play                   | `player-play`                   | `25:4268`   |
| Icon / Action / fabric-3               | `action-fabric-3`               | `423:18611` |
| Icon / Player / back                   | `player-back`                   | `25:4270`   |
| Icon / Player / forward                | `player-forward`                | `25:4272`   |
| Icon / Player / left                   | `player-left`                   | `25:4274`   |
| Icon / Player / stop                   | `player-stop-25-4276`           | `25:4276`   |
| Icon / Player / stop                   | `player-stop-25-4279`           | `25:4279`   |
| Icon / Player / level 1                | `player-level-1`                | `25:4281`   |
| Icon / Player / level 2                | `player-level-2`                | `25:4283`   |
| Icon / Player / mute                   | `player-mute`                   | `25:4285`   |
| Icon / Player / level 0                | `player-level-0`                | `25:4287`   |
| Icon / Player / disc                   | `player-disc`                   | `25:4289`   |
| Icon / Player / music                  | `player-music`                  | `25:4291`   |
| Icon / Player / speaker                | `player-speaker`                | `25:4293`   |
| Icon / Suggested / circle !            | `suggested-circle-25-4295`      | `25:4295`   |
| Icon / Suggested / circle check        | `suggested-circle-check`        | `25:4301`   |
| Icon / Suggested / octagon !           | `suggested-octagon`             | `25:4297`   |
| Icon / Suggested / triangle !          | `suggested-triangle`            | `25:4299`   |
| Icon / Suggested / square check        | `suggested-square-check`        | `25:4303`   |
| Icon / Suggested / circle -            | `suggested-circle-25-4305`      | `25:4305`   |
| Icon / Suggested / square -            | `suggested-square-25-4307`      | `25:4307`   |
| Icon / Suggested / circle +            | `suggested-circle-25-4309`      | `25:4309`   |
| Icon / Suggested / square +            | `suggested-square-25-4311`      | `25:4311`   |
| Icon / Suggested / circle x            | `suggested-circle-x`            | `25:4313`   |
| Icon / Suggested / octagon x           | `suggested-octagon-x`           | `25:4315`   |
| Icon / Suggested / symbol +            | `suggested-symbol-25-4323`      | `25:4323`   |
| Icon / Suggested / square x            | `suggested-square-x`            | `25:4317`   |
| Icon / Suggested / symbol x            | `suggested-symbol-x`            | `25:4327`   |
| Icon / Suggested / symbol check        | `suggested-symbol-check`        | `25:4319`   |
| Icon / Suggested / symbol -            | `suggested-symbol-25-4321`      | `25:4321`   |
| Icon / Suggested / symbol stop         | `suggested-symbol-stop`         | `25:4325`   |
| Icon / Suggested / circle ?            | `suggested-circle-25-4329`      | `25:4329`   |
| Icon / Suggested / octagon empty       | `suggested-octagon-empty`       | `25:4331`   |
| Icon / Suggested / triangle empty      | `suggested-triangle-empty`      | `25:4333`   |
| Icon / Action / thumb up               | `action-thumb-up`               | `25:4345`   |
| Icon / Action / znak                   | `action-znak`                   | `446:13855` |
| Icon / Suggested / circle empty        | `suggested-circle-empty`        | `25:4335`   |
| Icon / Suggested / square empty        | `suggested-square-empty`        | `25:4337`   |
| Icon / Suggested / circle info         | `suggested-circle-info`         | `25:4339`   |
| Icon / Action/ filters                 | `action-filters`                | `25:4341`   |
| Icon / Action / person user_filled     | `action-person-user-filled`     | `25:4343`   |
| Icon / Action / phone                  | `action-phone`                  | `25:4347`   |
| Icon / Action / settings               | `action-settings`               | `25:4349`   |
| Icon / Action / heart_filled           | `action-heart-filled`           | `25:4351`   |
| Icon / Action / person user_outline    | `action-person-user-outline`    | `25:4353`   |
| Icon / Action / heart_outline          | `action-heart-outline`          | `25:4355`   |
| Icon / Action / compare                | `action-compare`                | `25:4357`   |
| Icon / Action / compare_fill           | `action-compare-fill`           | `25:4359`   |
| Icon / Action / highlight              | `action-highlight`              | `25:4361`   |
| Icon / Action / save                   | `action-save`                   | `25:4363`   |
| Icon / Action / zoom in                | `action-zoom-in`                | `25:4365`   |
| Icon / Action / zoom out               | `action-zoom-out`               | `25:4367`   |
| Icon / Action / image                  | `action-image`                  | `25:4369`   |
| Icon / Action / edit form              | `action-edit-form`              | `25:4371`   |
| Icon / Action / link                   | `action-link`                   | `25:4373`   |
| Icon / Action / link 2                 | `action-link-2`                 | `25:4375`   |
| Icon / Action / list                   | `action-list`                   | `25:4377`   |
| Icon / Action / attachment             | `action-attachment`             | `25:4379`   |
| Icon / Action / scissors tool          | `action-scissors-tool`          | `25:4381`   |
| Icon / Action / copy                   | `action-copy`                   | `25:4383`   |
| Icon / Action / edit                   | `action-edit`                   | `25:4385`   |
| Icon / Action / menu_s                 | `action-menu-s`                 | `25:4399`   |
| Icon / Action / calendar               | `action-calendar`               | `25:4387`   |
| Icon / Action / clock                  | `action-clock`                  | `25:4389`   |
| Icon / Action / crop                   | `action-crop`                   | `25:4391`   |
| Icon / Action / symbol x               | `action-symbol-x`               | `25:4407`   |
| Icon / Action / backspace              | `action-backspace`              | `25:4393`   |
| Icon / Action / droplet                | `action-droplet`                | `25:4395`   |
| Icon / Action / filter                 | `action-filter`                 | `25:4397`   |
| Icon / Action / more horizontal        | `action-more-horizontal`        | `25:4401`   |
| Icon / Action / star                   | `action-star`                   | `25:4403`   |
| Icon / Action / menu                   | `action-menu`                   | `25:4405`   |
| Icon / Action / more vertical          | `action-more-vertical`          | `25:4409`   |
| Icon / Action / search                 | `action-search`                 | `25:4411`   |
| Icon / Action / send                   | `action-send`                   | `25:4413`   |
| Icon / Action / share                  | `action-share`                  | `25:4415`   |
| Icon / Action / share 2                | `action-share-2`                | `25:4417`   |
| Icon / Action / sliders                | `action-sliders`                | `25:4419`   |
| Icon / Action / delete 2               | `action-delete-2`               | `25:4421`   |
| Icon / Action / delete                 | `action-delete`                 | `25:4423`   |
| Icon / Action / camera off             | `action-camera-off`             | `25:4425`   |
| Icon / Action / camera on              | `action-camera-on`              | `25:4427`   |
| Icon / Action / download cloud         | `action-download-cloud`         | `25:4429`   |
| Icon / Action / download               | `action-download`               | `25:4431`   |
| Icon / Action / eye off                | `action-eye-off`                | `25:4433`   |
| Icon / Action / eye on                 | `action-eye-on`                 | `25:4435`   |
| Icon / Action / notification on        | `action-notification-on`        | `25:4453`   |
| Icon / Action / mic off                | `action-mic-off`                | `25:4437`   |
| Icon / Action / mic on                 | `action-mic-on`                 | `25:4439`   |
| Icon / Action / upload                 | `action-upload`                 | `25:4441`   |
| Icon / Action / zap off                | `action-zap-off`                | `25:4443`   |
| Icon / Action / zap on                 | `action-zap-on`                 | `25:4445`   |
| Icon / Action / battery charging       | `action-battery-charging`       | `25:4447`   |
| Icon / Action / battery default        | `action-battery-default`        | `25:4449`   |
| Icon / Action / notification off       | `action-notification-off`       | `25:4451`   |
| Icon / Action / shield off             | `action-shield-off`             | `25:4455`   |
| Icon / Action / shield on              | `action-shield-on`              | `25:4457`   |
| Icon / Action / video off              | `action-video-off`              | `25:4459`   |
| Icon / Action / video on               | `action-video-on`               | `25:4461`   |
| Icon / Action / wifi off               | `action-wifi-off`               | `25:4463`   |
| Icon / Action / wifi on                | `action-wifi-on`                | `25:4465`   |
| Icon / Action / locked                 | `action-locked`                 | `25:4467`   |
| Icon / Action / thumb down             | `action-thumb-down`             | `25:4469`   |
| Icon / Action / thumb down filled      | `action-thumb-down-filled`      | `25:4471`   |
| Icon / Action / thumb up filled        | `action-thumb-up-filled`        | `25:4473`   |
| Icon / Action / toggle left            | `action-toggle-left`            | `25:4475`   |
| Icon / Action / toggle right           | `action-toggle-right`           | `25:4477`   |
| Icon / Action / lock unlocked          | `action-lock-unlocked`          | `25:4479`   |
| Icon / Action / strech                 | `action-strech`                 | `25:4481`   |
| Icon / Action / bookmark               | `action-bookmark`               | `25:4483`   |
| Icon / Action / phone call             | `action-phone-call`             | `25:4485`   |
| Icon / Action / phone forwarded        | `action-phone-forwarded`        | `25:4487`   |
| Icon / Action / phone incoming         | `action-phone-incoming`         | `25:4489`   |
| Icon / Action / phone missed           | `action-phone-missed`           | `25:4491`   |
| Icon / Action / phone off              | `action-phone-off`              | `25:4493`   |
| Icon / Other / symbol-x_s              | `other-symbol-x-s`              | `25:4513`   |
| Icon / Action / phone outgoing         | `action-phone-outgoing`         | `25:4495`   |
| Icon / Action / user check             | `action-user-check`             | `25:4497`   |
| Icon / Action / user minus             | `action-user-minus`             | `25:4499`   |
| Icon / Action / user plus              | `action-user-plus`              | `25:4501`   |
| Icon / Action / user x                 | `action-user-x`                 | `25:4503`   |
| Icon / Action / users                  | `action-users`                  | `25:4505`   |
| Icon / Other / home                    | `other-home`                    | `25:4507`   |
| Icon / Other / percent                 | `other-percent`                 | `25:4509`   |
| Icon / Other / truck                   | `other-truck`                   | `25:4511`   |
| Icon / Other / compass                 | `other-compass`                 | `25:4515`   |
| Icon / Other / crosshair               | `other-crosshair`               | `25:4517`   |
| Icon / Other / globe                   | `other-globe`                   | `25:4519`   |
| Icon / Other / map pin                 | `other-map-pin`                 | `25:4521`   |
| Icon / Other / map                     | `other-map`                     | `25:4523`   |
| Icon / Other / navigation              | `other-navigation`              | `25:4525`   |
| Icon / Other / weather cloud drizzle   | `other-weather-cloud-drizzle`   | `25:4527`   |
| Icon / Other / weather cloud lightning | `other-weather-cloud-lightning` | `25:4529`   |
| Icon / Other / flag                    | `other-flag`                    | `25:4531`   |
| Icon / Other / shop tag fill           | `other-shop-tag-fill`           | `25:4533`   |
| Icon / Other / promotions fill         | `other-promotions-fill`         | `25:4535`   |
| Icon / Other / navigation 2            | `other-navigation-2`            | `25:4537`   |
| Icon / Other / weather cloud off       | `other-weather-cloud-off`       | `25:4539`   |
| Icon / Other /weather cloud rain       | `other-weather-cloud-rain`      | `25:4541`   |
| Icon / Other / weather cloud snow      | `other-weather-cloud-snow`      | `25:4543`   |
| Icon / Other / weather cloud           | `other-weather-cloud`           | `25:4545`   |
| Icon / Other / weather moon            | `other-weather-moon`            | `25:4547`   |
| Icon / Other / weather sun             | `other-weather-sun`             | `25:4549`   |
| Icon / Other / weather thermometer     | `other-weather-thermometer`     | `25:4551`   |
| Icon / Other / weather umbrella        | `other-weather-umbrella`        | `25:4553`   |
| Icon / Other / weather wind            | `other-weather-wind`            | `25:4555`   |
| Icon / Other / book open               | `other-book-open`               | `25:4558`   |
| Icon / Other / book                    | `other-book`                    | `25:4560`   |
| Icon / Other / file minus              | `other-file-minus`              | `25:4562`   |
| Icon / Other / file plus               | `other-file-plus`               | `25:4564`   |
| Icon / Other / file text               | `other-file-text`               | `25:4566`   |
| Icon / Other / file                    | `other-file`                    | `25:4568`   |
| Icon / Other / folder minus            | `other-folder-minus`            | `25:4570`   |
| Icon / Other / folder plus             | `other-folder-plus`             | `25:4572`   |
| Icon / Other / folder                  | `other-folder`                  | `25:4574`   |
| Icon / Other / frown                   | `other-frown`                   | `25:4576`   |
| Icon / Other / meh                     | `other-meh`                     | `25:4578`   |
| Icon / Other / smile                   | `other-smile`                   | `25:4580`   |
| Icon / Other / airplay                 | `other-airplay`                 | `25:4582`   |
| Icon / Other / aperture                | `other-aperture`                | `25:4584`   |
| Icon / Other / video cast              | `other-video-cast`              | `25:4586`   |
| Icon / Other / film                    | `other-film`                    | `25:4588`   |
| Icon / Other / monitor                 | `other-monitor`                 | `25:4590`   |
| Icon / Other / tv                      | `other-tv`                      | `25:4592`   |
| Icon / Other / archive                 | `other-archive`                 | `25:4594`   |
| Icon / Other / at sign                 | `other-at-sign`                 | `25:4596`   |
| Icon / Other / columns                 | `other-columns`                 | `25:4598`   |
| Icon / Other / grid                    | `other-grid`                    | `25:4600`   |
| Icon / Other / inbox                   | `other-inbox`                   | `25:4602`   |
| Icon / Other / layers                  | `other-layers`                  | `25:4604`   |
| Icon / Other / layout                  | `other-layout`                  | `25:4606`   |
| Icon / Other /mail                     | `other-mail`                    | `25:4608`   |
| Icon / Other / circle                  | `other-circle`                  | `25:4610`   |
| Icon / Other / package                 | `other-package`                 | `25:4613`   |
| Icon / Other / pocket                  | `other-pocket`                  | `25:4615`   |
| Icon / Other / printer                 | `other-printer`                 | `25:4617`   |
| Icon / Other / shopping bag            | `other-shopping-bag`            | `25:4619`   |
| Icon / Other / shopping cart           | `other-shopping-cart`           | `25:4621`   |
| Icon / Other / shopping cart_2         | `other-shopping-cart-2`         | `128:4458`  |
| Icon / Other / sidebar                 | `other-sidebar`                 | `25:4623`   |
| Icon / Other / tag                     | `other-tag`                     | `25:4625`   |
| Icon / Other / activity                | `other-activity`                | `25:4627`   |
| Icon / Other / anchor                  | `other-anchor`                  | `25:4629`   |
| Icon / Other / award                   | `other-award`                   | `25:4631`   |
| Icon / Other / box                     | `other-box`                     | `25:4633`   |
| Icon / Other / briefcase               | `other-briefcase`               | `25:4635`   |
| Icon / Other / pie chart               | `other-pie-chart`               | `25:4637`   |
| Icon / Other / clipboard               | `other-clipboard`               | `25:4639`   |
| Icon / Other / coffee                  | `other-coffee`                  | `25:4641`   |
| Icon / Other / credit card             | `other-credit-card`             | `25:4643`   |
| Icon / Other / gift                    | `other-gift`                    | `25:4645`   |
| Icon / Other / key                     | `other-key`                     | `25:4647`   |
| Icon / Other / loader                  | `other-loader`                  | `25:4649`   |
| Icon / Other / mouse pointer           | `other-mouse-pointer`           | `25:4651`   |
| Icon / Other / target                  | `other-target`                  | `25:4653`   |
| Icon / Other / tool                    | `other-tool`                    | `25:4655`   |
| Icon / Other / voicemail               | `other-voicemail`               | `25:4657`   |
| Icon / Other / watch                   | `other-watch`                   | `25:4659`   |
| Icon / Other / life buoy               | `other-life-buoy`               | `25:4661`   |
| Icon / Other / 2                       | `other-2`                       | `25:4703`   |
| Icon / Other / 3D                      | `other-3d`                      | `25:4705`   |
| Icon / Action / upload cloud           | `action-upload-cloud`           | `25:4707`   |
| Icon / Action / menu main              | `action-menu-main`              | `25:4709`   |
| Icon / Other / Chat_Conversation       | `other-chat-conversation`       | `25:4711`   |
| Icon / Other / Chat_Dots               | `other-chat-dots`               | `25:4713`   |
| Icon / Other / Chat                    | `other-chat`                    | `25:4715`   |
| Icon / Social /WhatsApp                | `social-whatsapp`               | `25:4717`   |
| Icon / Social /instagram               | `social-instagram`              | `25:4721`   |
| Icon / Other / rigidity-2              | `other-rigidity-2`              | `124:4351`  |
| Icon / Social / ru                     | `social-ru`                     | `251:20722` |
| Icon / Action / cena                   | `action-cena`                   | `423:18644` |
