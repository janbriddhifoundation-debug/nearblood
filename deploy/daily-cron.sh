#!/usr/bin/env bash
# Runs the app's daily reminders (proof + camp reminders). Scheduled from the deploy user's crontab.
set -euo pipefail
cd /srv/nearblood
CRON_SECRET=$(grep -E '^CRON_SECRET=' .env | cut -d= -f2- | tr -d '"')
curl -fsS --max-time 120 -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3100/api/cron/daily
echo
