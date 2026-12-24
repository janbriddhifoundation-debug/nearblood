#!/usr/bin/env bash
# Safe deploy of nearblood.com. Always use this script, never the steps by hand.
# Usage (from the project root, Docker Desktop running): bash deploy/build-and-ship.sh [ssh-host]
#
#  1. Checks: Docker up, type-check and lint pass.
#  2. Builds the image with the production address baked in (never the local .env address),
#     then scans the image for old/local addresses and stops if it finds any.
#  3. Backs up the live database and files on the server, and copies that backup to this PC.
#  4. Keeps the running image as nearblood-app:previous, loads the new one and restarts the app.
#  5. Smoke-tests the live site. If anything fails it rolls back to the previous image.
set -euo pipefail
HOST=${1:-diagnosio-vps}
APP_URL=https://nearblood.com   # baked into the build; deliberately NOT read from .env
LOCAL_BACKUPS=${NEARBLOOD_BACKUPS:-../../backups}   # outside the repo, on this PC
KEEP_LOCAL=10
step() { printf '\n== %s ==\n' "$*"; }
fail() { printf '\nSTOPPED: %s\n' "$*" >&2; exit 1; }

step "1/5 Checks"
docker info >/dev/null 2>&1 || fail "Docker Desktop is not running"
[ -z "$(git status --porcelain -- src prisma public package.json)" ] || echo "Note: uncommitted changes in src/ will be deployed. Commit them first if they're final."
npx tsc --noEmit || fail "type errors"
npm run -s lint || fail "lint errors"

step "2/5 Build"
LOCATIONIQ_KEY=$(grep -E '^NEXT_PUBLIC_LOCATIONIQ_KEY=' .env | cut -d= -f2- | tr -d '"'"'"'\r')
docker build --platform linux/amd64 --build-arg NEXT_PUBLIC_APP_URL="$APP_URL" --build-arg NEXT_PUBLIC_LOCATIONIQ_KEY="$LOCATIONIQ_KEY" -t nearblood-app:latest .
# The baked-in address must be nearblood.com: not the old Vercel project or the local dev server
# (libraries mention vercel.app on their own, so match our addresses exactly)
bad=$(docker run --rm --entrypoint sh nearblood-app:latest -c 'grep -rlE "floating-blood-bank|localhost:3002|127\.0\.0\.1:3002" .next/server .next/static --include=*.js 2>/dev/null | head -5' || true)
[ -z "$bad" ] || fail "the build contains a wrong site address in: $bad"
good=$(docker run --rm --entrypoint sh nearblood-app:latest -c 'grep -rl "https://nearblood.com" .next/server | wc -l')
[ "$good" -gt 0 ] || fail "the build doesn't contain https://nearblood.com"
echo "Address check OK ($good server files use $APP_URL)"

step "3/5 Backup (server + this PC)"
stamp=$(ssh "$HOST" '/srv/nearblood/backup.sh predeploy' | tee /dev/stderr | sed -n 's/.*db_\(.*\)\.dump.*/\1/p')
[ -n "$stamp" ] || fail "backup did not finish; nothing was deployed"
mkdir -p "$LOCAL_BACKUPS"
scp -q "$HOST:/srv/nearblood/backups/db_$stamp.dump" "$HOST:/srv/nearblood/backups/files_$stamp.tar.gz" "$LOCAL_BACKUPS/" || fail "could not copy the backup to this PC; nothing was deployed"
[ -s "$LOCAL_BACKUPS/db_$stamp.dump" ] || fail "local database backup is empty"
ls -1t "$LOCAL_BACKUPS"/db_*.dump | tail -n +$((KEEP_LOCAL + 1)) | xargs -r rm -f
ls -1t "$LOCAL_BACKUPS"/files_*.tar.gz | tail -n +$((KEEP_LOCAL + 1)) | xargs -r rm -f
echo "Backup $stamp saved on the server and in $LOCAL_BACKUPS"

step "4/5 Ship"
ssh "$HOST" 'sudo docker image inspect nearblood-app:latest >/dev/null 2>&1 && sudo docker tag nearblood-app:latest nearblood-app:previous || true'
docker save nearblood-app:latest | gzip -1 | ssh "$HOST" 'gunzip | sudo docker load'
scp -q deploy/docker-compose.yml deploy/backup.sh deploy/daily-cron.sh deploy/hourly-cron.sh "$HOST":/srv/nearblood/
ssh "$HOST" 'cd /srv/nearblood && chmod +x *.sh && sudo docker compose up -d'

step "5/5 Smoke test"
rollback() {
	echo "Rolling back to the previous image..." >&2
	ssh "$HOST" 'cd /srv/nearblood && sudo docker tag nearblood-app:previous nearblood-app:latest && sudo docker compose up -d app'
	fail "$1 (rolled back; the live site runs the previous version)"
}
for i in $(seq 1 30); do curl -sf -o /dev/null "$APP_URL/" && break; sleep 3; done
for p in / /about /contact /for-ngos /for-donors /terms /privacy /refund-policy /sitemap.xml; do
	code=$(curl -s -o /dev/null -w '%{http_code}' "$APP_URL$p")
	[ "$code" = 200 ] || rollback "$p returned $code"
done
# Private files must ask for sign-in (401), not crash (500)
code=$(curl -s -o /dev/null -w '%{http_code}' "$APP_URL/api/s3/ngo-reg-certificate/smoke-test.pdf")
[ "$code" = 401 ] || rollback "private file check returned $code instead of 401"
curl -s "$APP_URL/" | grep -qE "floating-blood-bank|localhost:3002" && rollback "home page links to a wrong address"
ssh "$HOST" 'sudo docker exec nearblood-app node -e "console.log(Intl.DateTimeFormat().resolvedOptions().timeZone)"' | grep -qE "Asia/(Kolkata|Calcutta)" || echo "Warning: the app is not on India time"
ssh "$HOST" 'sudo docker image prune -f >/dev/null'
echo
echo "Deployed and checked. Backup from just before: $stamp (server: /srv/nearblood/backups, PC: $LOCAL_BACKUPS)."
echo "To undo: ssh $HOST 'cd /srv/nearblood && sudo docker tag nearblood-app:previous nearblood-app:latest && sudo docker compose up -d app'"
