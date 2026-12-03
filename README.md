# NIFT — campus shoot coordination

Local-first PWA for NIFT students to post shoot requests, apply with a portfolio, chat privately, and leave reviews after a shoot is completed.

## Stack

- Next.js App Router + TypeScript + MUI
- Serwist PWA (service worker enabled in production builds)
- Prisma + SQLite
- Auth.js (email + password, `@nift.ac.in` allowlist)
- Socket.io private chat
- Local `uploads/` for portfolio media

## Setup

```bash
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

All seeded users share password `password123`:

| Email | Roles |
| --- | --- |
| `aria.model@nift.ac.in` | Model |
| `kabir.photo@nift.ac.in` | Photographer, Creative head |
| `meera.makeup@nift.ac.in` | Makeup |
| `dev.editor@nift.ac.in` | Editor |
| `ria.gear@nift.ac.in` | Equipment (+ owned gear) |

Seed also creates sample open requests, one completed request with reviews, and a chat thread.

## MVP flows

1. Register with name, department, semester, and multi-select roles (`@nift.ac.in` only)
2. Build profile portfolio (required before apply) and list owned gear
3. Browse the request board / create typed requests (model, photographer, makeup, editor, equipment)
4. Apply → private chat opens; owner can accept many or reject
5. Owner marks complete or cancel (cancel deletes related chats)
6. After complete, participants leave star + text reviews

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Custom server (Next + Socket.io) |
| `npm run build` / `npm start` | Production build + custom server |
| `npm run db:seed` | Re-seed demo data |
| `npm run db:reset` | Reset DB + re-seed |

## Notes

- Do not commit `uploads/` media or `.env`
- Auth secret and SQLite DB are local-only for development
- No paid cloud services required
