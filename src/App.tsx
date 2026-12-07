import { lazy, Suspense } from "react";
import { Link, usePath } from "./router";
import { Upload } from "./pages/Upload";
import { AddPlayer } from "./pages/AddPlayer";

// Recharts is heavy; keep it out of the Upload page bundle.
const Dashboard = lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })));

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const NAV = [
  { href: "/", label: "Upload", icon: icon("M12 5v14M5 12h14") },
  { href: "/dashboard", label: "Dashboard", icon: icon("M4 20V10M10 20V4M16 20v-7M22 20H2") },
  { href: "/players/new", label: "Add Player", icon: icon("M15 19a6 6 0 0 0-12 0M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6") },
];

export function App() {
  const path = usePath();

  let page;
  if (path === "/") page = <Upload />;
  else if (path === "/dashboard") page = <Dashboard />;
  else if (path === "/players/new") page = <AddPlayer />;
  else page = <NotFound />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 pb-28 pt-[max(1.25rem,env(safe-area-inset-top))] sm:pb-12">
      <header className="mb-5 flex items-center justify-between gap-4 sm:mb-8">
        <Link href="/" className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <span aria-hidden className="rounded-lg border-2 border-ink bg-sunny px-1.5 py-0.5 font-plate text-base font-bold tracking-widest sm:text-lg">
            GUH
          </span>
          <span className="text-gradient">Getters</span>
        </Link>

        {/* Nav: frosted bottom bar on phones, pill switcher in the header on larger screens */}
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:static sm:rounded-full sm:border sm:bg-white/70 sm:p-1 sm:pb-1 sm:shadow-sm"
        >
          <ul className="grid grid-cols-3 sm:flex sm:gap-1">
            {NAV.map((item) => {
              const active = path === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold transition-colors sm:min-h-10 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-4 sm:text-sm ${
                      active ? "text-grape sm:bg-brand sm:text-white sm:shadow-sm" : "text-muted hover:text-ink"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <main className="flex-1">
        <Suspense fallback={<div className="card text-center font-semibold text-muted">Loading…</div>}>{page}</Suspense>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div className="card text-center">
      <p className="text-2xl font-extrabold">No GUHs here</p>
      <Link href="/" className="btn btn-primary mt-4">
        Back to Upload
      </Link>
    </div>
  );
}
