// The Sandbox frame wraps every lesson: an explanation panel on one side and an
// interactive area on the other, with a Reset button always present. Lessons
// supply their own reset logic via the `onReset` prop and a `resetKey` they can
// bump to remount their interactive subtree.

import { Button } from './ui'

export function Sandbox({
  title,
  subtitle,
  explanation,
  children,
  onReset,
  deepDive,
}: {
  title: string
  subtitle?: string
  explanation: React.ReactNode
  children: React.ReactNode
  onReset: () => void
  /** Optional full-width "Go deeper" content rendered below the sandbox. */
  deepDive?: React.ReactNode
}) {
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        <Button variant="ghost" onClick={onReset}>
          <ResetIcon /> Reset sandbox
        </Button>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="lg:sticky lg:top-6 lg:self-start">{explanation}</div>
        <div className="rounded-2xl border border-slate-200 bg-surface-muted p-4 sm:p-6">
          {children}
        </div>
      </div>

      {deepDive}
    </section>
  )
}

function ResetIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}
