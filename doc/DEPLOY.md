# Deploying NearBlood

NearBlood runs on the VPS `189.72.155.160` (SSH host `diagnosio-vps`, user `deploy`) next to Diagnosio, but fully separate: its own Docker containers, its own folder, its own nginx site and certificate. Nothing of Diagnosio's (PM2, PostgreSQL 18 on 5432, `/srv/diagnosio-backend`, the `*.diagnosio.in` nginx sites) is used or changed.

## What runs where

| Piece | Where |
|---|---|
| App (Next.js, `nearblood-app`) | Docker, `127.0.0.1:3100` → nginx `/etc/nginx/sites-available/nearblood.com` (HTTPS by certbot, auto-renews) |
| Database (`nearblood-db`, PostgreSQL 17 + PostGIS 3.5) | Docker, internal only; data in `/srv/nearblood/data/postgres` |
| Files (`nearblood-files`, Versity S3 gateway) | Docker, internal only; every upload is a plain file in `/srv/nearblood/data/files/<bucket>/<folder>/<file>` |
| Settings and secrets | `/srv/nearblood/.env` (mode 600; never commit) |
| Backups | `/srv/nearblood/backups` (02:30 daily, kept 14 days) |
| Daily reminders | `daily-cron.sh` at 09:00 from the `deploy` user's crontab |
| Overdue requests, donation reminders | `hourly-cron.sh` at 17 minutes past every hour (`17 * * * *`), same crontab |
| SEO | nginx sends `www.nearblood.com` to `https://nearblood.com` (301) and adds HSTS; the app serves `sitemap.xml`, `robots.txt`, `manifest.webmanifest` and the share image (`opengraph-image`). |
| DNS | Hostinger (nameservers `ns1/ns2.dns-parking.com`): `A @ → 189.72.155.160`, `www` CNAME → `nearblood.com`. Hostinger email records (MX, SPF, DKIM, DMARC) are kept for `@nearblood.com` mail. |

Files in `deploy/` are the source of what lives in `/srv/nearblood`.

## Deploying a new version

From the project root on a PC with Docker running:

```bash
bash deploy/build-and-ship.sh
```

Always use this script; never run the build/load steps by hand. It:

1. type-checks and lints;
2. builds the image with `NEXT_PUBLIC_APP_URL=https://nearblood.com` hard-coded (`NEXT_PUBLIC_*` values are baked in at build time, and the local `.env` still has the old Vercel address), then scans the build and stops if it finds the old or a local address;
3. backs up the live database and files (`backups/db_<stamp>_predeploy.dump`, `files_<stamp>_predeploy.tar.gz`) and copies them to this PC (`NearBlood/backups`, last 10 kept);
4. tags the running image `nearblood-app:previous`, loads the new one and restarts the app;
5. smoke-tests the public pages and private-file access, and rolls back to `previous` automatically if a check fails.

To undo a deploy by hand: `ssh diagnosio-vps 'cd /srv/nearblood && sudo docker tag nearblood-app:previous nearblood-app:latest && sudo docker compose up -d app'`.

**Time zone:** the server and the app run on India time (`TZ: Asia/Kolkata`), so backups, logs, emails and receipts use IST. The database stores timestamps in UTC (Prisma's default); add 5:30 when reading raw rows, or use `AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata'` in SQL.

If the SSH connection drops during the upload, save the image to a file and `scp` it instead (`docker save nearblood-app:latest | gzip > app.tar.gz`, then on the server `gunzip -c app.tar.gz | sudo docker load` and `sudo docker compose up -d`). Never leave a half-finished `docker load` running: it locks the layers and every later load hangs.

## Database changes

Additive SQL from `doc/sql/` is applied with:

```bash
ssh diagnosio-vps 'sudo docker exec -i nearblood-db psql -U nearblood -d nearblood -v ON_ERROR_STOP=1' < doc/sql/<file>.sql
```

Never run `prisma migrate dev` / `migrate reset` against it. The database has no open port; to look at the data, run `sudo docker exec -it nearblood-db psql -U nearblood nearblood` on the server.

## Useful commands (on the server, in /srv/nearblood)

```bash
sudo docker compose ps                 # status
sudo docker logs -f nearblood-app      # app logs
sudo docker compose restart app        # restart the app
./backup.sh                            # backup now
```

## Restore a backup

```bash
cd /srv/nearblood
sudo docker compose stop app
sudo docker exec -i nearblood-db pg_restore -U nearblood -d nearblood --clean --if-exists --no-owner < backups/db_<stamp>.dump
sudo tar -xzf backups/files_<stamp>.tar.gz -C data      # replaces data/files
sudo docker compose start app
```

## Moving to another server

1. On the new server: install Docker, create `/srv/nearblood`, copy `.env`, `docker-compose.yml`, the scripts and the latest backup.
2. `sudo docker compose up -d db files`, restore the backup (above), load the app image and `sudo docker compose up -d`.
3. Add the nginx site from `deploy/nginx-nearblood.conf`, run `sudo certbot --nginx -d nearblood.com -d www.nearblood.com`, add the three cron lines, then point the `A` record at the new server.

## History

On 29 Nov 2026 NearBlood moved here from Vercel + Aiven PostgreSQL + Cloudflare R2. The one-off scripts used for that (`import-from-aiven.sh`, `sync-files-from-r2.sh`) are still in `/srv/nearblood` but are no longer needed. Aiven dumps include a private column option (`pg_attver`) that standard PostgreSQL rejects; the import strips it.
