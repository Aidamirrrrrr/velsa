# Proposal

## Why

Prettier настроен на `endOfLine: "lf"`, а Git for Windows по умолчанию включает `core.autocrlf=true` и выдаёт файлы в рабочую копию с CRLF. На свежем клоне в Windows `npm run format:check`, а с ним и весь `npm run verify`, падает: в проверке 487 файлов с CRLF и замечания Prettier в 94 файлах, хотя в репозитории они отформатированы. В CI на Linux проблемы нет (задача #61).

## What Changes

- Добавить `.gitattributes`: `* text=auto eol=lf` для текстовых файлов и `binary` для шрифтов, иконок, изображений, архивов и файлов SQLite.
- Описать в README правило LF и способ привести к LF уже существующий клон.

### Вне объёма

- Изменение правил Prettier и `.prettierignore`.
- Переформатирование файлов: содержимое репозитория уже хранится с LF.
- Настройка редакторов (`.editorconfig`).

## Capabilities

### New Capabilities

Нет. Изменение касается только процесса разработки и не меняет поведение приложения.

### Modified Capabilities

Нет.

## Impact

- Новый файл `.gitattributes` и раздел о форматировании в `README.md`.
- Содержимое отслеживаемых файлов не меняется: `git add --renormalize .` не даёт изменений.
- Код приложения, SEO, база данных и API не затрагиваются.

## Критерии приёмки

- В репозитории есть `.gitattributes` с `eol=lf` для текстовых файлов и правилами для бинарных.
- На свежем клоне в Windows с `core.autocrlf=true` `npm run format:check` проходит без ручных действий.
- `git add --renormalize .` не меняет ни одного файла.
- Инструкция для существующих клонов добавлена в документацию.
- `npm run verify` и CI проходят.
