#!/usr/bin/env bash
# Backup of the NearBlood database and files into /srv/nearblood/backups (keeps 14 days).
# Nightly from cron; build-and-ship.sh also runs it before every deploy as `backup.sh predeploy`.
# Restore: see doc/DEPLOY.md.
set -euo pipefail
cd /srv/nearblood
set -a; . ./.env; set +a

stamp=$(date +%Y-%m-%d_%H%M)${1:+_$1}   # server time is IST
mkdir -p backups
sudo docker exec nearblood-db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "backups/db_$stamp.dump"
sudo tar -czf "backups/files_$stamp.tar.gz" -C data files
find backups -type f -mtime +14 -delete
echo "$(date -Is) backup ok: db_$stamp.dump files_$stamp.tar.gz"
