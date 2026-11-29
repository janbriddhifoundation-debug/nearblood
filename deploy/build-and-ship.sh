#!/usr/bin/env bash
# Build the app image on this machine and load it on the server, then restart the app.
# Usage (from the project root, Docker running): bash deploy/build-and-ship.sh [ssh-host]
set -euo pipefail
HOST=${1:-diagnosio-vps}
APP_URL=${NEXT_PUBLIC_APP_URL:-https://nearblood.com}
LOCATIONIQ_KEY=$(grep -E '^NEXT_PUBLIC_LOCATIONIQ_KEY=' .env | cut -d= -f2- | tr -d '"')

docker build --platform linux/amd64 --build-arg NEXT_PUBLIC_APP_URL="$APP_URL" --build-arg NEXT_PUBLIC_LOCATIONIQ_KEY="$LOCATIONIQ_KEY" -t nearblood-app:latest .
docker save nearblood-app:latest | gzip -1 | ssh "$HOST" 'gunzip | sudo docker load'
scp deploy/docker-compose.yml deploy/backup.sh deploy/daily-cron.sh "$HOST":/srv/nearblood/
ssh "$HOST" 'cd /srv/nearblood && chmod +x *.sh && sudo docker compose up -d && sudo docker image prune -f'
