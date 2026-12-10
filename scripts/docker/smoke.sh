#!/bin/sh
set -eu

export COMPOSE_PROJECT_NAME="velsa-docker-smoke-$$"
export DATABASE_URL="file:/data/velsa.sqlite"
export PORT="${PORT:-3000}"

cleanup() {
    status=$?
    trap - EXIT
    if [ "$status" -ne 0 ]; then
        docker compose ps
        docker compose logs --no-color || true
    fi
    docker compose down --volumes --remove-orphans
    exit "$status"
}
trap cleanup EXIT

docker compose up --build --detach --wait --wait-timeout 240

http_status=$(curl --silent --output /dev/null --write-out '%{http_code}' "http://127.0.0.1:${PORT}/")
if [ "$http_status" != "200" ]; then
    printf 'Ожидался HTTP 200, получен %s\n' "$http_status" >&2
    exit 1
fi

uid=$(docker compose exec --no-TTY app id -u)
if [ "$uid" = "0" ]; then
    printf 'Контейнер приложения запущен от root\n' >&2
    exit 1
fi

docker compose exec --no-TTY app node -e 'const Database = require("better-sqlite3"); const db = new Database("/data/velsa.sqlite"); db.exec("CREATE TABLE IF NOT EXISTS docker_smoke (id INTEGER PRIMARY KEY, value TEXT NOT NULL)"); db.prepare("INSERT INTO docker_smoke (value) VALUES (?)").run("persisted"); db.close();'
docker compose up --detach --force-recreate --wait app

docker compose exec --no-TTY app node -e 'const Database = require("better-sqlite3"); const db = new Database("/data/velsa.sqlite"); const row = db.prepare("SELECT value FROM docker_smoke ORDER BY id DESC LIMIT 1").get(); db.close(); if (row?.value !== "persisted") process.exit(1);'

printf 'Контейнер прошёл smoke-проверку: HTTP 200, пользователь UID %s, SQLite сохранён после пересоздания.\n' "$uid"
