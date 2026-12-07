import { useEffect, useState, type FormEvent } from "react";
import { api, setLastFinder, type Player } from "../api";
import { navigate } from "../router";
import { MAX_NAME_LENGTH, nameKey, validateName } from "../../shared/validation";

export function AddPlayer() {
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<Player | null>(null);

  useEffect(() => {
    api.players().then(setPlayers, (e: Error) => setError(e.message));
  }, []);

  // Instant duplicate hint using the same key the server enforces.
  const key = nameKey(name);
  const alreadyExists = !!key && players?.some((p) => nameKey(p.name) === key);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = validateName(name);
    if (invalid) return setError(invalid);
    if (alreadyExists) return setError("That player already exists.");

    setBusy(true);
    setError(null);
    try {
      const player = await api.addPlayer(name);
      setAdded(player);
      setName("");
      setPlayers((ps) => [...(ps ?? []), player].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function goUpload(player: Player) {
    setLastFinder(player.id);
    navigate("/");
  }

  return (
    <div className="space-y-6">
      {added ? (
        <div className="card animate-pop text-center">
          <p className="text-5xl" aria-hidden>🎉</p>
          <p className="mt-3 text-2xl font-extrabold">Welcome to the hunt, {added.name}!</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button className="btn btn-primary" onClick={() => goUpload(added)}>
              Log a plate as {added.name} →
            </button>
            <button className="btn btn-ghost" onClick={() => setAdded(null)}>
              Add another player
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="card space-y-4" noValidate>
          <h1 className="text-3xl font-extrabold">Add a new player</h1>
          <div>
            <label htmlFor="player-name" className="label">
              Name
            </label>
            <input
              id="player-name"
              className="field"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              maxLength={MAX_NAME_LENGTH + 10}
              autoComplete="off"
              autoCapitalize="words"
              placeholder="e.g. Liesel King"
              aria-invalid={!!error || alreadyExists}
              aria-describedby="name-help"
            />
            <p id="name-help" className={`mt-2 text-sm font-semibold ${error || alreadyExists ? "text-red-700" : "text-muted"}`} role={error ? "alert" : undefined}>
              {error ?? (alreadyExists ? "That player already exists." : "Check the list below first — you might already be in!")}
            </p>
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={busy || !name.trim() || alreadyExists}>
            {busy ? "Adding…" : "Add Player"}
          </button>
        </form>
      )}

      <section className="card">
        <h2 className="mb-4 text-xl font-extrabold">
          Current players {players && <span className="font-semibold text-muted">({players.length})</span>}
        </h2>
        {players === null ? (
          <p className="text-muted">Loading…</p>
        ) : players.length === 0 ? (
          <p className="text-muted">No one yet — be the first GUH Getter!</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {players.map((p) => (
              <li
                key={p.id}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                  added?.id === p.id ? "animate-pop bg-brand text-white" : "bg-violet-50 text-violet-900"
                }`}
              >
                {p.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
