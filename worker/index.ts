import { cleanName, nameKey, parsePlate, validateName } from "../shared/validation";

interface Env {
  DB: D1Database;
}

const DOUBLE_SUBMIT_SECONDS = 60;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    try {
      return await route(request, url, env);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  },
} satisfies ExportedHandler<Env>;

async function route(request: Request, url: URL, env: Env): Promise<Response> {
  const key = `${request.method} ${url.pathname.replace(/\/+$/, "")}`;
  switch (key) {
    case "GET /api/players":
      return json(await listPlayers(env));
    case "POST /api/players":
      return createPlayer(request, env);
    case "GET /api/submissions":
      return json(await recentSubmissions(env, clampLimit(url.searchParams.get("limit"))));
    case "POST /api/submissions":
      return createSubmission(request, env);
    case "GET /api/stats":
      return json(await stats(env));
    default:
      return json({ error: "Not found" }, 404);
  }
}

// ---------- players ----------

async function listPlayers(env: Env) {
  const { results } = await env.DB.prepare(
    "SELECT id, name FROM players ORDER BY name COLLATE NOCASE",
  ).all<{ id: number; name: string }>();
  return results;
}

async function createPlayer(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  const raw = typeof body.name === "string" ? body.name : "";
  const error = validateName(raw);
  if (error) return json({ error }, 400);

  const name = cleanName(raw);
  const row = await env.DB.prepare(
    "INSERT INTO players (name, name_key) VALUES (?1, ?2) ON CONFLICT(name_key) DO NOTHING RETURNING id, name",
  )
    .bind(name, nameKey(name))
    .first<{ id: number; name: string }>();

  if (!row) return json({ error: "That player already exists." }, 409);
  return json(row, 201);
}

// ---------- submissions ----------

async function createSubmission(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  const plate = typeof body.plate === "string" ? parsePlate(body.plate) : null;
  if (!plate) return json({ error: "Plates look like GUH followed by 3 digits, e.g. GUH 123." }, 400);

  const playerId = Number(body.playerId);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    return json({ error: "Please pick who found the plate." }, 400);
  }

  // One atomic batch: the insert decides is_new and applies the double-tap guard
  // in the same statement, and we fetch the finder's name alongside it.
  const [insert, player] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO submissions (plate, player_id, is_new)
       SELECT ?1, p.id, NOT EXISTS (SELECT 1 FROM submissions WHERE plate = ?1)
       FROM players p
       WHERE p.id = ?2
         AND NOT EXISTS (
           SELECT 1 FROM submissions
           WHERE plate = ?1 AND player_id = ?2
             AND created_at > datetime('now', ?3)
         )
       RETURNING is_new`,
    ).bind(plate, playerId, `-${DOUBLE_SUBMIT_SECONDS} seconds`),
    env.DB.prepare("SELECT name FROM players WHERE id = ?1").bind(playerId),
  ]);

  const playerName = (player.results[0] as { name: string } | undefined)?.name;
  if (!playerName) return json({ error: "That player doesn't exist. Try refreshing the page." }, 400);

  const inserted = insert.results[0] as { is_new: number } | undefined;
  if (!inserted) {
    return json(
      { error: `Looks like a double-tap — ${playerName} just logged that plate. Give it a minute!` },
      429,
    );
  }

  return json({ plate, isNew: inserted.is_new === 1, playerName }, 201);
}

interface RecentRow {
  id: number;
  plate: string;
  playerName: string;
  isNew: boolean;
  createdAt: string;
}

async function recentSubmissions(env: Env, limit: number): Promise<RecentRow[]> {
  const { results } = await env.DB.prepare(
    `SELECT s.id, s.plate, p.name AS playerName, s.is_new AS isNew, s.created_at AS createdAt
     FROM submissions s JOIN players p ON p.id = s.player_id
     ORDER BY s.id DESC LIMIT ?1`,
  )
    .bind(limit)
    .all<Omit<RecentRow, "isNew"> & { isNew: number }>();
  return results.map((r) => ({ ...r, isNew: r.isNew === 1 }));
}

// ---------- stats ----------

async function stats(env: Env) {
  const [totals, perPlayer, found] = await env.DB.batch([
    env.DB.prepare(
      "SELECT COUNT(*) AS totalSubmissions, COUNT(DISTINCT plate) AS uniquePlates FROM submissions",
    ),
    env.DB.prepare(
      `SELECT p.id, p.name, COUNT(s.id) AS submissions, COALESCE(SUM(s.is_new), 0) AS firstFinds
       FROM players p LEFT JOIN submissions s ON s.player_id = p.id
       GROUP BY p.id
       ORDER BY submissions DESC, firstFinds DESC, p.name COLLATE NOCASE`,
    ),
    env.DB.prepare(
      `SELECT substr(s.plate, 4) AS number, p.id AS playerId, p.name AS firstFinder, s.created_at AS foundAt
       FROM submissions s JOIN players p ON p.id = s.player_id
       WHERE s.is_new = 1
       ORDER BY number`,
    ),
  ]);

  const t = totals.results[0] as { totalSubmissions: number; uniquePlates: number };
  return {
    totalSubmissions: t.totalSubmissions,
    uniquePlates: t.uniquePlates,
    perPlayer: perPlayer.results,
    foundNumbers: found.results,
    recent: await recentSubmissions(env, 20),
  };
}

// ---------- helpers ----------

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw new HttpError(400, "Invalid request body.");
}

function clampLimit(raw: string | null): number {
  const n = Number(raw ?? 20);
  return Number.isInteger(n) ? Math.min(Math.max(n, 1), 100) : 20;
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
