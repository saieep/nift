# NIFT Crew — campus shoot coordination

Local-first PWA for NIFT students to coordinate shoots: home feed of people + photoshoot posts, typed requests, private chat, buddy/mentor links, and reviews.

## Stack

- Next.js App Router + TypeScript + MUI (illuminating blue / black / purple theme)
- Serwist PWA (service worker enabled in production builds)
- Prisma + SQLite
- Auth.js (email + password, `@nift.ac.in` allowlist)
- Socket.io private chat
- Local `uploads/` for user-uploaded portfolio, avatars, and shoot media
- Seeded demo imagery under `public/seed/`

## Setup

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To pick up a fresh demo dataset (including new seed images), run:

```bash
npm run db:reset
```

### Auth secret (required)

Auth.js needs a signing secret. After copying `.env.example` → `.env`, set **`AUTH_SECRET`** to a long random string:

```bash
# macOS / Linux / Git Bash / WSL
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output into `.env` as `AUTH_SECRET=...`.

- Preferred env var: `AUTH_SECRET`
- Legacy alias also accepted: `NEXTAUTH_SECRET` (used only if `AUTH_SECRET` is empty)
- On Windows, keep `.env` in the **repo root** (same folder as `package.json`). Do not commit `.env`.
- In local development only, if both are missing the app falls back to a fixed dev secret and logs a warning. Production requires a real secret.

For local runs, set `NEXTAUTH_URL` / `AUTH_URL` to `http://localhost:3000`. On Fly leave them unset (or set to the public `https://` origin); see `DEPLOY.md`.

## Demo accounts

All seeded users share password `password123`:

| Email | Roles |
| --- | --- |
| `aria.model@nift.ac.in` | Model |
| `kabir.photo@nift.ac.in` | Photographer, Creative head |
| `meera.makeup@nift.ac.in` | Makeup |
| `dev.editor@nift.ac.in` | Editor |
| `ria.gear@nift.ac.in` | Equipment (+ owned gear) |
| `isha.runway@nift.ac.in` | Model |
| `arjun.street@nift.ac.in` | Photographer |
| `navya.creative@nift.ac.in` | Creative head, Editor |
| `veera.model@nift.ac.in` | Model |
| `diya.beauty@nift.ac.in` | Makeup, Editor |
| `samir.glam@nift.ac.in` | Makeup |
| `tara.accessories@nift.ac.in` | Model, Equipment |

Seed also creates sample open requests, shoot posts with real imagery, buddy/mentor links, one completed request with reviews, and a chat thread.

## App layout

- **Public landing** at `/` (signed-out); signed-in users are sent to `/feed`
- **Desktop (signed-in):** LinkedIn-style 3 columns — left mini-profile + nav, center feed, right messages / suggested people / pending buddy-mentor requests
- **Mobile (signed-in):** single-column feed, bottom nav (Home, Requests, Messages, Profile), drawers for left/right panels
- App pages require login; unauthenticated visitors are redirected to `/login` with a callback URL

## Main flows

1. Land on `/`, then register or log in (`@nift.ac.in` only)
2. Set a profile picture, portfolio (required before apply), and owned gear
3. Home feed (`/feed`): browse/search members by role/department, share shoot posts, see request highlights
4. Request board / create typed requests; apply → private chat; owner accept-many / reject
5. Buddy or mentor requests (accept/decline); shown on profiles and network page
6. Owner marks complete or cancel (cancel deletes related chats); reviews after complete
7. Sign out returns to the public landing page

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Custom server (Next + Socket.io) |
| `npm run build` / `npm start` | Production build + custom server |
| `npm run db:seed` | Re-seed demo data |
| `npm run db:reset` | Reset DB + re-seed (use after pulling seed image changes) |
| `npm run backup` | Backup SQLite DB + `uploads/` (see `scripts/backup.sh`) |

## Deploy (Fly.io)

Production deploy (single always-on machine, SQLite + uploads on a Fly volume) is documented in **[DEPLOY.md](./DEPLOY.md)** — install flyctl, `fly launch --no-deploy`, create volume, set secrets, `fly deploy`, backups, and cost notes.

## Notes

- Do not commit `uploads/` media or `.env`
- Auth secret (`AUTH_SECRET`) and SQLite DB are local-only for development
- Demo seed imagery lives under `public/seed/` (served as static `/seed/...` URLs); user uploads go to `uploads/` / `UPLOAD_DIR`
- Uploaded images are compressed with `sharp` (WebP); max 10 MB per file
- Favicon lives at `src/app/favicon.ico` (App Router); do not also add `public/favicon.ico`
- Brand logo: `public/brand/nift-crew-logo.svg`; PWA icons under `public/icons/`
