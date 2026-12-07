# GUH Getters 🚗

Spot `GUH 123` license plates, log them, climb the leaderboard. See `context.md` for the full spec.

React + Vite + Tailwind frontend, served with the `/api/*` routes by one Cloudflare Worker backed by D1.

## Local development

```sh
npm install
npm run db:migrate:local   # create the local D1 tables
npm run dev                # build UI + wrangler dev → http://localhost:8787
```

For hot reload while editing the UI, run `npx wrangler dev` in one terminal and `npm run dev:ui` in another
(Vite proxies `/api` to wrangler on :8787).

`npm test` runs the plate-normalization and name-dedupe tests.

## Deploy (free tier)

```sh
npx wrangler login                 # once
npx wrangler d1 create guh-getters # once — paste the database_id into wrangler.jsonc
npm run db:migrate:remote
npm run deploy
```

## Layout

- `worker/index.ts` — API (`/api/players`, `/api/submissions`, `/api/stats`)
- `shared/validation.ts` — plate + name rules used by both client and server
- `migrations/` — D1 schema
- `src/pages/` — Upload, Dashboard, Add Player
