#!/usr/bin/env bash
# Closes overdue blood requests and reminds confirmed donors. Scheduled every hour from the deploy user's crontab.
set -euo pipefail
cd /srv/nearblood
CRON_SECRET=$(grep -E '^CRON_SECRET=' .env | cut -d= -f2- | tr -d '"')
curl -fsS --max-time 120 -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3100/api/cron/hourly
echo
