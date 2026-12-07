import { useEffect, useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { api, parseDbDate, type Stats } from "../api";
import { MAX_COLORED_PLAYERS, OTHER_COLOR, playerColors } from "../colors";
import { Plate } from "../components/Plate";
import { Link } from "../router";

const TOTAL_PLATES = 1000;
const REFRESH_MS = 30_000;

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => api.stats().then((s) => (setStats(s), setError(null)), (e: Error) => setError(e.message));
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  const colors = useMemo(() => playerColors(stats?.perPlayer.map((p) => p.id) ?? []), [stats]);

  if (!stats) {
    return <div className="card text-center text-xl font-bold">{error ?? "Loading the scoreboard…"}</div>;
  }

  const pct = (stats.uniquePlates / TOTAL_PLATES) * 100;

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4">
        <StatTile label="Unique plates" value={stats.uniquePlates}>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-violet-100" aria-hidden>
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(pct, stats.uniquePlates ? 1 : 0)}%` }} />
          </div>
          <p className="mt-2 text-sm font-semibold text-muted">
            {stats.uniquePlates} of {TOTAL_PLATES} GUH plates found
          </p>
        </StatTile>
        <StatTile label="Total submissions" value={stats.totalSubmissions}>
          <p className="mt-4 text-sm font-semibold text-muted">Every sighting = 1 point</p>
        </StatTile>
      </div>

      {stats.totalSubmissions === 0 ? (
        <div className="card text-center">
          <p className="text-2xl font-extrabold">No GUHs spotted yet 👀</p>
          <p className="mt-1 text-muted">Get out there and start hunting!</p>
          <Link href="/" className="btn btn-primary mt-4">
            Log the first plate
          </Link>
        </div>
      ) : (
        <>
          <GuhBoard stats={stats} colors={colors} />
          <SharePie stats={stats} colors={colors} />
          <Leaderboard stats={stats} colors={colors} />
        </>
      )}
    </div>
  );
}

function StatTile({ label, value, children }: { label: string; value: number; children?: React.ReactNode }) {
  return (
    <div className="card">
      <p className="text-xs font-bold uppercase tracking-wider text-muted sm:text-sm">{label}</p>
      <p className="text-gradient mt-1 text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl">{value.toLocaleString()}</p>
      {children}
    </div>
  );
}

// ---------- GUH Board ----------

function GuhBoard({ stats, colors }: { stats: Stats; colors: Map<number, string> }) {
  const found = useMemo(() => new Map(stats.foundNumbers.map((f) => [f.number, f])), [stats]);
  const [active, setActive] = useState<string | null>(null);
  const cells = useMemo(() => Array.from({ length: TOTAL_PLATES }, (_, i) => String(i).padStart(3, "0")), []);

  const detail = active ? found.get(active) : null;
  const finders = legendEntries(stats, colors, (p) => stats.foundNumbers.some((f) => f.playerId === p.id));

  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-extrabold">The GUH Board</h2>
        <p className="text-sm font-semibold text-muted">000 → 999 · colored by first finder</p>
      </div>

      {/* Detail line: follows hover on desktop, tap on phones */}
      <div className="mb-4 flex min-h-12 items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2 text-sm" aria-live="polite">
        {active ? (
          <>
            <Plate plate={`GUH${active}`} size="sm" />
            {detail ? (
              <span className="font-semibold">
                First found by <b>{detail.firstFinder}</b> · {parseDbDate(detail.foundAt).toLocaleDateString()}
              </span>
            ) : (
              <span className="text-muted">Not found yet — go get it!</span>
            )}
          </>
        ) : (
          <span className="text-muted">Hover or tap a square to see who found it.</span>
        )}
      </div>

      <div
        className="grid grid-cols-[repeat(25,minmax(0,1fr))] gap-[2px] sm:grid-cols-[repeat(40,minmax(0,1fr))]"
        role="group"
        aria-label={`GUH Board: ${found.size} of ${TOTAL_PLATES} plates found`}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
      >
        {cells.map((n) => {
          const f = found.get(n);
          return (
            <button
              key={n}
              type="button"
              aria-label={f ? `GUH ${n}, found by ${f.firstFinder}` : `GUH ${n}, not found`}
              className={`aspect-square rounded-[3px] transition-transform ${
                f ? "hover:scale-150 hover:z-10" : "bg-slate-100"
              } ${active === n ? "relative z-10 scale-150 ring-2 ring-ink" : ""}`}
              style={f ? { backgroundColor: colors.get(f.playerId) ?? OTHER_COLOR } : undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(n)}
              onFocus={() => setActive(n)}
              onClick={() => setActive(n)}
              tabIndex={f ? 0 : -1}
            />
          );
        })}
      </div>

      <Legend entries={finders} />
    </section>
  );
}

// ---------- Pie ----------

function SharePie({ stats, colors }: { stats: Stats; colors: Map<number, string> }) {
  const entries = legendEntries(stats, colors, (p) => p.submissions > 0);
  return (
    <section className="card">
      <h2 className="mb-2 text-2xl font-extrabold">Who's spotting the most</h2>
      <div className="relative h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={entries}
              dataKey="value"
              nameKey="name"
              innerRadius="55%"
              outerRadius="95%"
              stroke="#fff"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {entries.map((e) => (
                <Cell key={e.name} fill={e.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v) => [`${v} submissions`, ""]}
              separator=""
              contentStyle={{ borderRadius: 12, border: "1px solid #e7e5f0", boxShadow: "0 8px 24px -12px rgb(22 19 45 / 0.3)", fontFamily: "inherit", fontWeight: 600 }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tabular-nums">{stats.totalSubmissions}</span>
          <span className="text-sm font-semibold text-muted">sightings</span>
        </div>
      </div>
      <Legend entries={entries} showValue total={stats.totalSubmissions} />
    </section>
  );
}

// ---------- Legend (shared by board + pie) ----------

interface LegendEntry {
  name: string;
  color: string;
  value: number;
}

/** Players matching `include`, in signup order; players past the palette fold into "Others". */
function legendEntries(
  stats: Stats,
  colors: Map<number, string>,
  include: (p: Stats["perPlayer"][number]) => boolean,
): LegendEntry[] {
  const bySignup = [...stats.perPlayer].sort((a, b) => a.id - b.id);
  const entries: LegendEntry[] = [];
  let others = 0;
  bySignup.forEach((p, i) => {
    if (!include(p)) return;
    if (i < MAX_COLORED_PLAYERS) entries.push({ name: p.name, color: colors.get(p.id)!, value: p.submissions });
    else others += p.submissions;
  });
  const hasOthers = bySignup.slice(MAX_COLORED_PLAYERS).some(include);
  if (hasOthers) entries.push({ name: "Others", color: OTHER_COLOR, value: others });
  return entries;
}

function Legend({ entries, showValue, total }: { entries: LegendEntry[]; showValue?: boolean; total?: number }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
      {entries.map((e) => (
        <li key={e.name} className="flex items-center gap-2 text-sm font-semibold">
          <span className="size-3.5 shrink-0 rounded-[4px]" style={{ backgroundColor: e.color }} aria-hidden />
          {e.name}
          {showValue && total ? (
            <span className="text-muted">
              {e.value} ({Math.round((e.value / total) * 100)}%)
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

// ---------- Leaderboard ----------

const MEDALS = ["🥇", "🥈", "🥉"];

function Leaderboard({ stats, colors }: { stats: Stats; colors: Map<number, string> }) {
  // Server already sorts by submissions, then first finds. Ties share a rank.
  let rank = 0;
  let prev: string | null = null;
  const rows = stats.perPlayer.map((p, i) => {
    const key = `${p.submissions}:${p.firstFinds}`;
    if (key !== prev) rank = i + 1;
    prev = key;
    return { ...p, rank };
  });

  return (
    <section className="card">
      <h2 className="mb-3 text-2xl font-extrabold">Leaderboard</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">Player</th>
              <th className="py-2 pr-2 text-right">Points</th>
              <th className="py-2 text-right">First finds</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-line/70 last:border-0">
                <td className="py-2.5 pr-2 text-xl font-bold">{MEDALS[p.rank - 1] ?? p.rank}</td>
                <td className="py-2.5 pr-2 font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-[4px]" style={{ backgroundColor: colors.get(p.id) }} aria-hidden />
                    {p.name}
                  </span>
                </td>
                <td className="py-2.5 pr-2 text-right text-lg font-bold tabular-nums">{p.submissions}</td>
                <td className="py-2.5 text-right font-semibold tabular-nums">{p.firstFinds}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
