# Резервная копия и восстановление SQLite

Команды работают с томом `sqlite-data` из `compose.yaml`. Нужны Docker с Compose v2 и выставленный `DATABASE_URL`, как в [руководстве Docker](docker.md). Запускать из корня репозитория.

```sh
export DATABASE_URL=file:/data/velsa.sqlite
```

## Копия

Приложение останавливать не нужно. Том для копий принадлежит пользователю процесса и имеет права `0700`, копии создаются с правами `0600`. Если том создан ранее, проверьте его владельца и права перед запуском.

```sh
docker compose -f compose.yaml -f compose.backup.yaml run --rm --build backup
```

Команда печатает имя файла вида `velsa-20261213T205500000Z-1a2b3c4d.sqlite` в томе `sqlite-backups`. Хранится 14 последних копий, другое число задаётся переменной `BACKUP_KEEP`. Код выхода 0 означает, что копия прошла проверку целостности.

Список копий:

```sh
docker compose -f compose.yaml -f compose.backup.yaml run --rm --entrypoint ls backup /snapshot
```

## Перенос за пределы сервера

Том с копиями лежит на том же диске, что и база, и не защищает от потери сервера. Выгрузите копию в каталог на компьютере и перенесите в защищённое хранилище:

```sh
umask 077
test ! -e velsa-backup.sqlite &&
set -o noclobber &&
docker compose -f compose.yaml -f compose.backup.yaml run --rm -T --entrypoint cat backup /snapshot/ИМЯ_КОПИИ > velsa-backup.sqlite
```

В копии есть персональные данные покупателей. Не добавляйте её в git и не пересылайте по открытым каналам.

## Восстановление

Всё, что записано после снимка, будет потеряно. Сначала остановите приложение и все другие процессы, способные писать в этот том. Если нельзя подтвердить остановку всех процессов, не восстанавливайте рабочий файл. Проверьте копию на отдельном томе перед восстановлением рабочей базы:

```sh
docker compose stop app &&
running_apps="$(docker compose ps --status running --services app)" &&
test -z "$running_apps" &&
docker compose -f compose.yaml -f compose.backup.yaml run --rm backup restore ИМЯ_КОПИИ --confirm &&
docker compose up --detach --wait
```

Перед заменой прежнее состояние сохраняется в том же томе: `before-restore-*` для исправной базы (из него можно восстановиться той же командой) или `damaged-*` для повреждённой (файлы для разбора). Эти файлы удаляются только вручную. `up` заново применяет миграции, поэтому копия предыдущей версии схемы обновится.

## Ограничения

- Расписания нет: запуск по cron или таймеру настраивается на сервере отдельно.
- Копии не шифруются и не выгружаются во внешнее хранилище.
- `docker compose -f compose.yaml -f compose.backup.yaml down --volumes` удаляет и базу, и копии.
