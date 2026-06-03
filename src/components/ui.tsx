// Small shared UI primitives used across every lesson. Keeping them here keeps
// buttons, panels and pills visually consistent between tracks.

import { motion } from 'framer-motion'

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className = '',
  type = 'button',
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'danger' | 'amber'
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-brand text-white hover:bg-brand-deep focus:ring-brand/30 shadow-sm',
    ghost:
      'bg-white text-ink-soft border border-slate-200 hover:bg-surface-muted focus:ring-slate-200',
    danger: 'bg-invalid text-white hover:bg-red-600 focus:ring-invalid/30 shadow-sm',
    amber: 'bg-mining text-white hover:bg-amber-600 focus:ring-mining/30 shadow-sm',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold outline-none transition focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

/** A labelled panel that frames an explanation block. */
export function ExplainPanel({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-brand-soft bg-brand-soft/40 p-5">
      <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-brand-deep">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-[11px] text-white">
          ?
        </span>
        {title}
      </h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-ink-soft">
        {children}
      </div>
    </div>
  )
}

/**
 * An inline glossary term. Renders the word with a dotted underline and reveals
 * a plain-English definition on hover (desktop) or tap/focus (touch + keyboard).
 * Use it the first time a piece of jargon appears in a lesson.
 */
export function Term({
  children,
  def,
}: {
  children: React.ReactNode
  def: React.ReactNode
}) {
  return (
    <span className="group relative inline-block">
      <button
        type="button"
        className="cursor-help border-b border-dotted border-brand/70 font-semibold text-brand-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-60 max-w-[80vw] -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-left text-xs font-normal normal-case leading-snug tracking-normal text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {def}
      </span>
    </span>
  )
}

/**
 * A "Go deeper" container that frames a stack of collapsible Disclosure items
 * below a lesson's interactive area, for learners who want the full story.
 */
export function DeepDive({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-t border-slate-200 pt-6">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
        Go deeper
      </h3>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

/**
 * One collapsible question/answer, built on the native <details> element so it
 * works without JS state and stays keyboard- and screen-reader-friendly.
 */
export function Disclosure({
  q,
  children,
  defaultOpen = false,
}: {
  q: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-slate-200 bg-white px-4 py-3 open:bg-surface"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {q}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
        {children}
      </div>
    </details>
  )
}

/** Animated key/value stat pill. */
export function Stat({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: React.ReactNode
  tone?: 'neutral' | 'valid' | 'invalid' | 'mining' | 'brand'
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-surface-sunken text-ink-soft',
    valid: 'bg-valid-soft text-emerald-700',
    invalid: 'bg-invalid-soft text-red-700',
    mining: 'bg-mining-soft text-amber-700',
    brand: 'bg-brand-soft text-brand-deep',
  }
  return (
    <div className={`rounded-xl px-3 py-2 ${tones[tone]}`}>
      <div className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
        {label}
      </div>
      <motion.div
        key={String(value)}
        initial={{ opacity: 0.3, y: -2 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-mono text-base font-bold tabular-nums"
      >
        {value}
      </motion.div>
    </div>
  )
}
