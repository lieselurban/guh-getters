# GUH Getters — Project Context

A small, fun group game: players spot real-world license plates in the format **GUH 123** and log them. The app tracks who found what, how many unique plates exist, and total submissions.

## Stack (decided)

- **Frontend:** React + Vite + TypeScript, Tailwind CSS
- **Backend:** A single Cloudflare Worker serving the API (`/api/*`) and the built frontend as static assets
- **Database:** Cloudflare D1 (SQLite)
- **Charts:** Recharts
- **Celebration effect:** `canvas-confetti`
- **Deploy:** `wrangler deploy` (Cloudflare free tier)
- Keep dependencies minimal. No auth provider, no ORM required (plain SQL through the D1 binding is fine).

Verify current Wrangler config syntax (e.g. `wrangler.jsonc` / `assets` block) and D1 free-tier limits in the Cloudflare docs before scaffolding; don't rely on memory.

## Access control

- **Fully open.** No passcode, no login, no accounts. Anyone with the URL can view and submit.
- Players are just names for tracking.
- Lightweight abuse guards only: server-side input validation, max name length 40 chars, and the 60-second double-submit block.

## Data rules

### Plates
- Valid format: exactly `GUH` + 3 digits.
- Normalize input before validating: uppercase, strip spaces and dashes. Store canonical form as `GUH123`, display as `GUH 123`.
- Accept `guh123`, `GUH-123`, `guh 123`. Reject `GUH12`, `GUH1234`, `GUHA12`, anything not starting with GUH.
- Validate on both client and server (server is the source of truth).

### Players
- The "finder" is the person who spotted the plate; the person typing it in may be someone else. No link between the two is needed.
- Players are created **only** on the dedicated "Add New Player" page. The upload page never creates players.
- Upload page finder field is a plain dropdown of existing players (sorted A–Z). Finder is required.
- Keep duplicate prevention simple: server stores a `name_key` = lowercase, trimmed, internal whitespace collapsed, with a `UNIQUE` constraint. This blocks `Liesel King` vs `liesel  king`. No fuzzy matching.
- Display name keeps the user's casing (`Liesel King`).

### Scoring
- **Every submission = 1 point** for the finder, including repeat sightings of a plate already in the system.
- A plate is **unique/new** when its canonical value has never been submitted before by anyone.
- Also record the **first finder** of each plate (for fun stats), but it doesn't affect score.
- Guard against accidental double-taps: reject an identical player + plate submission within 60 seconds (return a friendly message).

## Database schema (D1)

```sql
CREATE TABLE players (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  name_key    TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE submissions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  plate        TEXT NOT NULL,              -- canonical, e.g. 'GUH123'
  player_id    INTEGER NOT NULL REFERENCES players(id),
  is_new       INTEGER NOT NULL DEFAULT 0, -- 1 if first-ever sighting of this plate
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_submissions_plate  ON submissions(plate);
CREATE INDEX idx_submissions_player ON submissions(player_id);
```

- Unique plate count = `SELECT COUNT(DISTINCT plate) FROM submissions`
- Total submissions = `SELECT COUNT(*) FROM submissions`
- Determine `is_new` inside the same request (check for existing plate, then insert). Use a D1 batch so the check and insert run together.
- Use D1 migrations (`wrangler d1 migrations create/apply`) rather than ad-hoc SQL.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/players` | List players (id, name) for the dropdown |
| POST | `/api/players` | `{ name }` → creates player, or 409 "That player already exists" if `name_key` matches |
| POST | `/api/submissions` | `{ plate, playerId }` → `{ plate, isNew, playerName }` or 400 with validation message |
| GET | `/api/stats` | Everything the dashboard needs in one call (see below) |
| GET | `/api/submissions?limit=20` | Recent activity feed |

`/api/stats` returns: `totalSubmissions`, `uniquePlates`, `perPlayer` (name, submissions, firstFinds), `foundNumbers` (list of the 3-digit numbers found, for the grid), and `recent` submissions.

## Pages

1. **Upload (`/`)** — the main page.
   - Header at the top of the page reading exactly: **"Don't forget to upload in the shared album!"** Style it as a bright, eye-catching banner.
   - Plate input with a fixed "GUH" prefix look (user types the 3 digits; pasting full `GUH 123` also works).
   - Finder dropdown of existing players (required). Below it, a small link: "Not on the list? Add a new player" → goes to the Add New Player page.
   - Submit button.
   - **New plate:** confetti burst + big toast/modal: **"You found a unique plate!"**
   - **Repeat plate:** smaller positive message, e.g. "GUH 123 spotted again — +1 for Liesel!" (still counts as a point).
   - Remember the last selected finder in `localStorage` for convenience.
2. **Dashboard (`/dashboard`)**
   - Stat tiles: **Unique plates** and **Total submissions** (also "X of 1000 GUH plates found").
   - **Pie chart:** submission share by player.
   - **Fun visual — "GUH Board":** a 1000-cell grid (000–999, e.g. 25×40 or 40×25). Found numbers light up in bright colors (optionally colored by first finder); hover/tap shows plate, first finder, and date. Feels like a bingo card filling up.
   - Leaderboard list: rank, name, submissions, first finds.
   - Recent activity feed (last ~20).
3. **Add New Player (`/players/new`)**
   - Single name input + "Add Player" button.
   - Shows the current player list underneath so people can see if they're already in before adding.
   - On success: fun confirmation ("Welcome to the hunt, Liesel King!") and a button back to Upload with the new player preselected.
   - On duplicate: friendly error "That player already exists."
- Nav between Upload, Dashboard and Add Player always visible.

## Design

- Title everywhere: **GUH Getters**.
- Bright, fun, playful: saturated colors, rounded corners, chunky buttons, a bold display font (e.g. a Google Font like "Fredoka" or "Baloo 2"), subtle bounce animations.
- Mobile-first — most submissions will happen on phones. Large tap targets, no horizontal scroll.
- Plate rendering: style plate numbers like a little license plate (border, rounded rectangle, monospace-ish font).
- Accessible contrast for text even with bright backgrounds.

## Deployment

- Claude should handle: scaffolding, creating the D1 database, migrations, and `wrangler deploy`. No secrets are needed.
- The user must run `wrangler login` once (browser auth) — or provide a scoped `CLOUDFLARE_API_TOKEN` if deploying from a non-interactive environment.
- **Free tier only.** Deploy to the free `*.workers.dev` URL. No custom domain. Do not enable any paid Cloudflare plan or feature.
- Add npm scripts: `dev`, `build`, `deploy`, `db:migrate:local`, `db:migrate:remote`.

## Build order

1. Scaffold Vite + React + Worker project, confirm local dev works (`wrangler dev`).
2. D1 schema + migrations.
3. Players + submissions API with validation and tests for plate normalization and name-key dedupe.
4. Add New Player page, then Upload page + celebration.
5. Dashboard (tiles, pie, GUH Board, leaderboard, feed).
6. Styling pass, mobile check.
7. Deploy, then smoke-test the live URL.

## Out of scope (for now)

- Individual user accounts
- Photo uploads of plates
- Editing/deleting submissions from the UI (can be done via `wrangler d1 execute` if needed — consider a simple admin delete later)