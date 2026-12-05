# Deploy NIFT on Fly.io

Short guide for a **single always-on machine** (about 10 concurrent users, low cost). Works from **Windows**, macOS, or Linux. On Windows, use **PowerShell**, **Windows Terminal**, or **Git Bash**; commands below are the same once `fly` is on your PATH.

The app uses a custom Node server (`server.ts`) with Socket.io, Prisma + SQLite, and a Fly volume for the database and uploads.

---

## 1. Install flyctl

- **Windows (PowerShell):**  
  `iwr https://fly.io/install.ps1 -useb | iex`
- **macOS / Linux:**  
  `curl -L https://fly.io/install.sh | sh`
- Confirm: `fly version`

Create a free Fly account at [fly.io](https://fly.io) if you do not have one.

## 2. Log in

```bash
fly auth login
```

A browser window opens to finish sign-in.

## 3. Launch the app (no deploy yet)

From the **repo root** (where `fly.toml` and `Dockerfile` live):

```bash
fly launch --no-deploy
```

- Reuse the existing `fly.toml` / Dockerfile when prompted.
- Pick an **app name** (must be unique on Fly) and a **region** close to your users.
- Say **no** to Postgres/Redis — this app uses SQLite on a volume.
- If Fly rewrites `app` / `primary_region` in `fly.toml`, that is expected.

## 4. Create a persistent volume

Volume name must match `mounts.source` in `fly.toml` (`nift_data`):

```bash
fly volumes create nift_data --size 3 --region <your-region>
```

Use the **same region** as the app. 3 GB is enough for SQLite + compressed images for a small campus group.

## 5. Set secrets (never commit these)

**`AUTH_SECRET` is a runtime secret.** Fly injects secrets when the machine starts — they are **not** available during the Docker/`next build` image build. Set `AUTH_SECRET` (or `NEXTAUTH_SECRET`) with `fly secrets set` **before** the machine boots; otherwise the process exits immediately with a clear missing-secret error. Do not bake a real secret into the image.

Generate a secret and set Auth.js variables:

```bash
# Any machine with Node:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```bash
fly secrets set AUTH_SECRET="<paste-the-hex-string>"
```

`fly.toml` already sets `AUTH_TRUST_HOST=true`. The app derives the public origin from `X-Forwarded-Host` / `Host` and `X-Forwarded-Proto` (Fly sets these), so **`AUTH_URL` / `NEXTAUTH_URL` are optional**. Do **not** set them to `http://localhost:3000` on Fly — that would send sign-out / auth redirects to localhost. In production the process also ignores those secrets when they point at localhost / `0.0.0.0` / `127.0.0.1`.

Optional but recommended once you know the hostname (keeps Auth.js callbacks pinned to HTTPS):

```bash
fly secrets set AUTH_URL="https://<your-app>.fly.dev"
# NEXTAUTH_URL is an alias; set the same value if you use it
fly secrets set NEXTAUTH_URL="https://<your-app>.fly.dev"
```

Optional demo seed **only if the User table has zero rows** (off by default). Accepted values: `true`, `1`, or `yes` (case-insensitive):

```bash
fly secrets set SEED_ON_EMPTY=true
```

Unset after the first successful boot so later deploys never re-seed:

```bash
fly secrets unset SEED_ON_EMPTY
```

### Reseed demo data (`SEED_FORCE`)

If an earlier boot left an empty or **demo-only** database and you need to run the seed again without SSH/CLI:

```bash
fly secrets set SEED_FORCE=true
fly deploy
fly secrets unset SEED_FORCE
```

`SEED_FORCE` will:

- Seed when there are **0 users**, or
- Wipe and reseed **only** when every existing user is a known demo email from `prisma/seed.ts`

It **refuses** (and fails the boot) if any non-demo / real account exists. Never use it on a DB with real campus users — delete the volume or restore a backup instead if you truly need a clean slate.

Boot logs always say whether seeding ran or was skipped and why (`[entrypoint]` / `[maybe-seed]`). A failed seed exits non-zero so the machine does not come up pretending demo login should work.

## 6. Deploy

```bash
fly deploy
```

On boot the container:

1. Ensures `/data/db` and `/data/uploads` exist  
2. Runs `prisma migrate deploy`  
3. Optionally seeds based on **User count** (not merely “DB file exists”) when `SEED_ON_EMPTY` / `SEED_FORCE` is set  
4. Starts `npm start` (custom server on `0.0.0.0:$PORT`)

Open: `https://<your-app>.fly.dev` — signed-out visitors see the public landing page at `/`. After login, `/` redirects to `/feed`.

Health check: `GET /api/health`

## 7. First-run data (if you did not seed)

- **Register** a real `@nift.ac.in` account in the UI, **or**
- Temporarily set `SEED_ON_EMPTY=true`, redeploy once, then unset it (or use `SEED_FORCE` as above).

Seeded demo password (when seed runs): `password123`  
Examples: `aria.model@nift.ac.in`, `kabir.photo@nift.ac.in` (see README).

## 8. Custom domain (optional)

```bash
fly certs add www.example.com
```

Follow DNS instructions Fly prints. Then either leave `AUTH_URL` unset (Fly headers are enough) or pin it to the custom domain:

```bash
fly secrets set AUTH_URL="https://www.example.com" NEXTAUTH_URL="https://www.example.com"
```

## 9. Logs and SSH

```bash
fly logs
fly status
fly ssh console
```

Check seed lines after deploy:

```bash
fly logs | grep -E '\[entrypoint\]|\[maybe-seed\]|Seed complete'
```

## 10. Updating the app

```bash
git pull
fly deploy
```

Expect a **brief chat disconnect** while the single machine restarts. SQLite + uploads stay on the volume.

### After fixing auth / seed issues on an existing app

1. Merge/deploy the latest image (`fly deploy`).
2. Confirm `AUTH_SECRET` is set. Confirm `AUTH_URL` / `NEXTAUTH_URL` are either unset or set to the public `https://…` origin — never `localhost`.
3. If demo login still fails because the volume never got demo users:
   - Prefer `SEED_FORCE=true` + redeploy (safe if only demo emails exist), then unset `SEED_FORCE`.
   - Or, if the volume is disposable and has **no real users**, destroy and recreate it (Fly dashboard → **Volumes** → destroy `nift_data`, then `fly volumes create nift_data --size 3 --region <region>`), set `SEED_ON_EMPTY=true`, deploy, unset the seed secret.
4. Hard-refresh the browser (or clear site data) so an old service worker does not keep a stale navigation cache. The PWA `start_url` is `/` (landing); signed-in users are redirected to `/feed`.

## 11. Backups

### App script (DB + uploads)

On the machine:

```bash
fly ssh console -C "/app/scripts/backup.sh"
```

Backup lands under `/app/backups/nift-backup-<timestamp>/` inside the container (ephemeral disk). **Download it** before the machine recycles:

```bash
fly ssh sftp get /app/backups/<folder-name>
```

Or open an SFTP session:

```bash
fly ssh sftp shell
```

Locally (dev DB + `./uploads`):

```bash
chmod +x scripts/backup.sh   # once, on macOS/Linux/Git Bash
DATABASE_URL="file:./prisma/dev.db" UPLOAD_DIR="./uploads" ./scripts/backup.sh
```

The script prefers `sqlite3 .backup` (consistent snapshot). `sqlite3` is installed in the Docker image.

### Fly volume snapshots

Fly can snapshot volumes (provider-side). In the Fly dashboard: **Volumes → Snapshots**, or see current Fly docs for `fly volumes snapshots`. Snapshots protect against disk loss; the app script is better for taking a portable copy of DB + uploads.

### Restore (overview)

1. Stop or scale down writers if possible: `fly machine stop` / redeploy after restore.  
2. Upload `prod.db` to `/data/db/prod.db` and extract uploads into `/data/uploads` via `fly ssh sftp` / `fly ssh console`.  
3. Start the app again (`fly machine start` or `fly deploy`).  
4. Confirm login and that media URLs still resolve.

## 12. Cost expectations (~\$4–7 / month)

Approximate always-on costs (check [Fly pricing](https://fly.io/docs/about/pricing/) for current numbers):

| Item | Ballpark |
| --- | --- |
| shared-cpu-1x · 512 MB RAM · always on | ~\$4–6 / mo |
| 3 GB volume | under \$1 / mo |
| Bandwidth | usually tiny for campus use |

Bump memory in `fly.toml` to `1024` (`memory_mb = 1024`) if you see OOM kills under image upload load. Still expect roughly **\$4–7 / mo** in this size band.

## 13. Known limits

- **Single machine** — no multi-region HA; volume is attached to one VM.
- **Deploys** briefly drop WebSocket chat; clients should reconnect.
- **SQLite** — fine for ~10 concurrent users; not for heavy write fan-out.
- **Uploads** — images are compressed server-side (WebP); max **10 MB** per file; JPEG/PNG/WebP/GIF and MP4/WebM only.
- Secrets like `AUTH_SECRET` must be set with `fly secrets set` **before the machine starts** — never commit them. They are runtime-only (not present at image build time).
- Middleware must read Auth.js `__Secure-*` session cookies behind Fly HTTPS; older builds that called `getToken()` without `secureCookie` treated every visitor as signed out after a “successful” login.

## 14. Local Docker smoke test (optional)

Simulate Fly (no `AUTH_URL` — headers must supply the public origin):

```bash
docker build -t nift .
mkdir -p .data/db .data/uploads
docker run --rm -p 3000:3000 \
  -e AUTH_SECRET=dev-docker-secret-change-me \
  -e AUTH_TRUST_HOST=true \
  -e SEED_ON_EMPTY=true \
  -v "$(pwd)/.data:/data" \
  nift
```

On Windows PowerShell, use `${PWD}/.data:/data` for the volume mount. Restart the container with the same `-v` mount to confirm DB + uploads persist.

Verify with Fly-like headers (never expect `localhost` in `Location`):

```bash
# Signed-out landing
curl -sI -H 'Host: nift.fly.dev' -H 'X-Forwarded-Host: nift.fly.dev' -H 'X-Forwarded-Proto: https' \
  http://127.0.0.1:3000/

# Signed-in `/` → `/feed` (after logging in and saving cookies)
curl -sI -H 'Host: nift.fly.dev' -H 'X-Forwarded-Host: nift.fly.dev' -H 'X-Forwarded-Proto: https' \
  -b cookies.txt http://127.0.0.1:3000/

# Auth sign-out redirect target must be `/` or https://nift.fly.dev/ — not localhost
curl -s -X POST \
  -H 'Host: nift.fly.dev' -H 'X-Forwarded-Host: nift.fly.dev' -H 'X-Forwarded-Proto: https' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -H 'X-Auth-Return-Redirect: 1' \
  -b cookies.txt \
  --data-urlencode 'csrfToken=<from /api/auth/csrf>' \
  --data-urlencode 'callbackUrl=/' \
  http://127.0.0.1:3000/api/auth/signout
```

Browser checks against `http://localhost:3000` are fine for local UI; production redirects must follow the forwarded host above.

Also confirm a **wrong** `AUTH_URL=http://localhost:3000` is ignored in production (boot log: `Ignoring AUTH_URL=...`) and sign-out still returns a public or relative URL.
