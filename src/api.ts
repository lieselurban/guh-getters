export interface Player {
  id: number;
  name: string;
}

export interface Submission {
  id: number;
  plate: string;
  playerName: string;
  isNew: boolean;
  createdAt: string;
}

export interface Stats {
  totalSubmissions: number;
  uniquePlates: number;
  perPlayer: { id: number; name: string; submissions: number; firstFinds: number }[];
  foundNumbers: { number: string; playerId: number; firstFinder: string; foundAt: string }[];
  recent: Submission[];
}

export interface SubmitResult {
  plate: string;
  isNew: boolean;
  playerName: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export const api = {
  players: () => request<Player[]>("/api/players"),
  addPlayer: (name: string) => request<Player>("/api/players", { method: "POST", body: JSON.stringify({ name }) }),
  submit: (plate: string, playerId: number) =>
    request<SubmitResult>("/api/submissions", { method: "POST", body: JSON.stringify({ plate, playerId }) }),
  stats: () => request<Stats>("/api/stats"),
};

/** D1 timestamps are UTC "YYYY-MM-DD HH:MM:SS". */
export function parseDbDate(s: string): Date {
  return new Date(s.replace(" ", "T") + "Z");
}

const LAST_FINDER_KEY = "guh:lastFinder";

export function getLastFinder(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_FINDER_KEY));
    return Number.isInteger(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function setLastFinder(id: number) {
  try {
    localStorage.setItem(LAST_FINDER_KEY, String(id));
  } catch {
    // storage unavailable (private mode etc.) — not essential
  }
}
