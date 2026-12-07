import { useEffect, useRef, useState, type FormEvent } from "react";
import confetti from "canvas-confetti";
import { api, getLastFinder, setLastFinder, type Player, type SubmitResult } from "../api";
import { Link } from "../router";
import { Plate } from "../components/Plate";
import { displayPlate, normalizePlate, parsePlate } from "../../shared/validation";

/** Turn whatever was typed or pasted ("GUH 123", "guh-12", "4") into up to 3 digits. */
function toDigits(value: string): string {
  let v = normalizePlate(value);
  if (v.startsWith("GUH")) v = v.slice(3);
  return v.replace(/\D/g, "").slice(0, 3);
}

function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#ffd60a", "#db2777", "#6d28d9", "#a21caf", "#38bdf8"];
  confetti({ particleCount: 160, spread: 100, origin: { y: 0.6 }, colors });
  setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 70, origin: { x: 0 }, colors }), 250);
  setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 70, origin: { x: 1 }, colors }), 400);
}

export function Upload() {
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [playerId, setPlayerId] = useState<number | "">("");
  const [digits, setDigits] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [unique, setUnique] = useState<SubmitResult | null>(null);
  const [repeat, setRepeat] = useState<SubmitResult | null>(null);
  const plateInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.players().then((ps) => {
      setPlayers(ps);
      const last = getLastFinder();
      if (last && ps.some((p) => p.id === last)) setPlayerId(last);
    }, (e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!repeat) return;
    const t = setTimeout(() => setRepeat(null), 5000);
    return () => clearTimeout(t);
  }, [repeat]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const plate = parsePlate(`GUH${digits}`);
    if (!plate) return setError("Enter the 3 digits after GUH, e.g. 123.");
    if (playerId === "") return setError("Pick who found the plate.");

    setBusy(true);
    setError(null);
    setRepeat(null);
    try {
      const result = await api.submit(plate, playerId);
      setDigits("");
      if (result.isNew) {
        setUnique(result);
        celebrate();
      } else {
        setRepeat(result);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const ready = digits.length === 3 && playerId !== "";

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex items-center justify-center gap-3 rounded-3xl bg-brand px-5 py-4 text-center text-lg font-extrabold text-white shadow-[0_12px_32px_-12px_rgb(162_28_175/0.7)] sm:text-xl"
      >
        <span aria-hidden className="text-2xl">📸</span>
        Don't forget to upload in the shared album!
      </div>

      <form onSubmit={onSubmit} className="card space-y-6" noValidate>
        <div>
          <label htmlFor="plate" className="label">
            Plate number
          </label>
          <div
            className="flex items-stretch overflow-hidden rounded-2xl border-2 border-ink bg-white shadow-[0_2px_8px_-4px_rgb(22_19_45/0.3)] transition focus-within:ring-4 focus-within:ring-violet-200"
            onClick={() => plateInput.current?.focus()}
          >
            <span className="flex items-center border-r-2 border-ink bg-sunny px-4 font-plate text-3xl font-bold tracking-[0.18em] sm:text-4xl" aria-hidden>
              GUH
            </span>
            <input
              ref={plateInput}
              id="plate"
              className="w-full min-w-0 bg-white px-4 py-3 font-plate text-3xl font-bold tracking-[0.3em] placeholder:text-slate-300 focus:outline-none sm:text-4xl"
              inputMode="numeric"
              autoComplete="off"
              placeholder="123"
              value={digits}
              onChange={(e) => {
                setDigits(toDigits(e.target.value));
                setError(null);
              }}
              aria-describedby="plate-help"
              aria-label="Plate number: the 3 digits after GUH"
            />
          </div>
          <p id="plate-help" className="mt-2 text-sm text-muted">
            Type the 3 digits — pasting "GUH 123" works too.
          </p>
        </div>

        <div>
          <label htmlFor="finder" className="label">
            Who found it?
          </label>
          <select
            id="finder"
            className="field appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22><path d=%22M6 9l6 6 6-6%22 stroke=%22%235b5870%22 stroke-width=%222.5%22 stroke-linecap=%22round%22 fill=%22none%22/></svg>')] bg-[length:1.5rem] bg-[right_1rem_center] bg-no-repeat pr-12"
            value={playerId}
            required
            onChange={(e) => {
              const id = Number(e.target.value);
              setPlayerId(id || "");
              if (id) setLastFinder(id);
              setError(null);
            }}
          >
            <option value="">{players === null ? "Loading players…" : "Choose a player"}</option>
            {players?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Link href="/players/new" className="mt-2.5 inline-block text-sm font-semibold text-grape underline decoration-violet-300 decoration-2 underline-offset-4 hover:decoration-grape">
            Not on the list? Add a new player
          </Link>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-semibold text-red-800">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary w-full text-lg" disabled={busy || !ready}>
          {busy ? "Checking…" : "Submit GUH"}
        </button>
      </form>

      {repeat && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md animate-pop rounded-2xl bg-ink px-5 py-3.5 text-center font-bold text-white shadow-[0_16px_40px_-12px_rgb(22_19_45/0.6)] sm:bottom-8"
        >
          <span className="text-sunny">{displayPlate(repeat.plate)}</span> spotted again — +1 for {repeat.playerName}!
        </div>
      )}

      {unique && <UniqueModal result={unique} onClose={() => setUnique(null)} />}
    </div>
  );
}

function UniqueModal({ result, onClose }: { result: SubmitResult; onClose: () => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="unique-title"
    >
      <div className="card w-full max-w-sm animate-pop text-center" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm font-bold uppercase tracking-widest text-bubblegum">First ever sighting</p>
        <h2 id="unique-title" className="mt-1 text-3xl font-extrabold">
          You found a unique plate!
        </h2>
        <div className="my-6">
          <Plate plate={result.plate} size="lg" />
        </div>
        <p className="font-semibold text-muted">Nice one, {result.playerName}! 🎉</p>
        <button ref={closeBtn} className="btn btn-primary mt-6 w-full" onClick={onClose}>
          Woohoo!
        </button>
      </div>
    </div>
  );
}
