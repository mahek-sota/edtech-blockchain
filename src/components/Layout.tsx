// App shell: the brand header and the four top-level track tabs. The active tab
// is driven by the route so deep links highlight correctly.

import { NavLink, Outlet } from 'react-router-dom'
import { TRACKS } from '../content/tracks'

export function Layout() {
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-white shadow-sm">
              <ChainIcon />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-ink">
              Learn<span className="text-brand">Blockchain</span>
            </span>
            <span className="ml-1 hidden rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-deep sm:inline">
              real crypto, live
            </span>
          </NavLink>

          <nav className="-mb-px flex gap-1 overflow-x-auto thin-scroll">
            {TRACKS.map((t) => (
              <NavLink
                key={t.id}
                to={t.path}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-t-lg border-b-2 px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'border-brand text-brand-deep'
                      : 'border-transparent text-slate-500 hover:text-ink'
                  }`
                }
              >
                {t.label}
                {!t.available && (
                  <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-400">
                    soon
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-10 pt-6 text-center text-xs text-slate-400 sm:px-6">
        Every hash and signature on this site is computed for real in your
        browser - SHA-256 via the Web Crypto family, ECDSA via @noble/curves.
      </footer>
    </div>
  )
}

function ChainIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 17H7A5 5 0 0 1 7 7h2" />
      <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  )
}
