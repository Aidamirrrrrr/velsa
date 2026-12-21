#!/bin/sh
set -eu

export COMPOSE_PROJECT_NAME="velsa-docker-smoke-$$"
export DATABASE_URL="file:/data/velsa.sqlite"
export PORT="${PORT:-3000}"

# Не используем настройки магазина и почты с машины разработчика.
unset NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_VELSA_PHONE NEXT_PUBLIC_VELSA_EMAIL NEXT_PUBLIC_VELSA_SOCIALS
unset VELSA_PRIVACY_JSON VELSA_OFFER_JSON VELSA_TERMS_JSON VELSA_COOKIES_JSON
unset VELSA_RETURNS_JSON VELSA_DETAILS_JSON VELSA_CHECKOUT_OPTIONS VELSA_STAFF_DIRECTORY
unset VELSA_AUTH_ORIGIN VELSA_SMTP_USER VELSA_SMTP_APP_PASSWORD VELSA_TRUST_EDGE
export CI=1

compose() {
    docker compose --env-file /dev/null -f compose.yaml "$@"
}

cleanup() {
    status=$?
    trap - EXIT
    if [ "$status" -ne 0 ]; then
        compose ps
        compose logs --no-color || true
    fi
    compose down --volumes --remove-orphans
    exit "$status"
}
trap cleanup EXIT

compose up --build --detach --wait --wait-timeout 240

http_status=$(curl --silent --output /dev/null --write-out '%{http_code}' "http://127.0.0.1:${PORT}/")
if [ "$http_status" != "200" ]; then
    printf 'Ожидался HTTP 200, получен %s\n' "$http_status" >&2
    exit 1
fi

uid=$(compose exec --no-TTY app id -u)
if [ "$uid" = "0" ]; then
    printf 'Контейнер приложения запущен от root\n' >&2
    exit 1
fi

# Проверяем обновление публичной карты на том же работающем production-контейнере.
compose exec --no-TTY --env VELSA_SITEMAP_SMOKE=1 app node --input-type=module - < scripts/docker/sitemap-probe.mjs

compose exec --no-TTY app node -e 'const Database = require("better-sqlite3"); const db = new Database("/data/velsa.sqlite"); db.exec("CREATE TABLE IF NOT EXISTS docker_smoke (id INTEGER PRIMARY KEY, value TEXT NOT NULL)"); db.prepare("INSERT INTO docker_smoke (value) VALUES (?)").run("persisted"); db.close();'
compose up --detach --force-recreate --wait app

compose exec --no-TTY app node -e 'const Database = require("better-sqlite3"); const db = new Database("/data/velsa.sqlite"); const row = db.prepare("SELECT value FROM docker_smoke ORDER BY id DESC LIMIT 1").get(); db.close(); if (row?.value !== "persisted") process.exit(1);'

printf 'Контейнер прошёл smoke-проверку: HTTP 200, пользователь UID %s, SQLite сохранён после пересоздания.\n' "$uid"
