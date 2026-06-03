// The reusable Block - the visual atom of the whole platform.
//
// Every track renders blocks through this one component so the color language
// stays identical everywhere: valid = green, tampered = red, mining = amber.

import { motion } from 'framer-motion'
import { shortHash } from '../lib/crypto'

export type BlockStatus = 'valid' | 'invalid' | 'mining' | 'idle'

export interface BlockProps {
  index: number
  data: string
  nonce: number
  prevHash: string
  hash: string
  status?: BlockStatus
  /** Show the full 64-char hashes instead of shortened previews. */
  expanded?: boolean
  /** Optional editable data field. When provided the data area becomes an input. */
  onDataChange?: (value: string) => void
  /** Optional footer slot for per-lesson actions (e.g. a re-mine button). */
  footer?: React.ReactNode
  /** Highlight the prev-hash field - used when animating a hash flowing in. */
  highlightPrev?: boolean
  className?: string
}

const statusStyles: Record<
  BlockStatus,
  { ring: string; badge: string; label: string; bar: string }
> = {
  valid: {
    ring: 'border-valid ring-valid/30',
    badge: 'bg-valid-soft text-emerald-700',
    label: 'Valid',
    bar: 'bg-valid',
  },
  invalid: {
    ring: 'border-invalid ring-invalid/30',
    badge: 'bg-invalid-soft text-red-700',
    label: 'Tampered',
    bar: 'bg-invalid',
  },
  mining: {
    ring: 'border-mining ring-mining/30 animate-pulse-mine',
    badge: 'bg-mining-soft text-amber-700',
    label: 'Mining…',
    bar: 'bg-mining',
  },
  idle: {
    ring: 'border-slate-200 ring-transparent',
    badge: 'bg-slate-100 text-slate-500',
    label: 'Block',
    bar: 'bg-slate-300',
  },
}

function Field({
  label,
  children,
  highlight,
}: {
  label: string
  children: React.ReactNode
  highlight?: boolean
}) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </div>
      <div
        className={`mt-0.5 rounded-md px-2 py-1 font-mono text-xs transition-colors ${
          highlight ? 'bg-brand-soft text-brand-deep' : 'bg-surface-sunken text-ink-soft'
        }`}
      >
        {children}
      </div>
    </div>
  )
}

export function Block({
  index,
  data,
  nonce,
  prevHash,
  hash,
  status = 'idle',
  expanded = false,
  onDataChange,
  footer,
  highlightPrev,
  className = '',
}: BlockProps) {
  const s = statusStyles[status]
  const fmt = (h: string) => (expanded ? h : shortHash(h))

  return (
    <motion.div
      layout
      className={`w-full rounded-2xl border-2 bg-surface p-4 shadow-sm ring-4 transition-colors ${s.ring} ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-xs font-bold text-white">
            #{index}
          </span>
          <span className="text-sm font-semibold text-ink">Block</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${s.badge}`}
        >
          {s.label}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Data
          </div>
          {onDataChange ? (
            <input
              value={data}
              onChange={(e) => onDataChange(e.target.value)}
              className="mt-0.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              aria-label={`Block ${index} data`}
            />
          ) : (
            <div className="mt-0.5 truncate rounded-md bg-surface-sunken px-2 py-1 text-sm text-ink-soft">
              {data || <span className="italic text-slate-300">empty</span>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Nonce">
            <motion.span
              key={nonce}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
            >
              {nonce}
            </motion.span>
          </Field>
          <Field label="Difficulty target">
            <span className="text-slate-400">leading 0s</span>
          </Field>
        </div>

        <Field label="Prev hash" highlight={highlightPrev}>
          <span className="hash-text">{fmt(prevHash)}</span>
        </Field>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Own hash
          </div>
          <motion.div
            key={hash}
            initial={{ backgroundColor: 'rgba(99,102,241,0.18)' }}
            animate={{ backgroundColor: 'rgba(241,245,249,1)' }}
            transition={{ duration: 0.6 }}
            className="mt-0.5 rounded-md px-2 py-1 font-mono text-xs text-ink-soft"
          >
            <span className="hash-text">{fmt(hash)}</span>
          </motion.div>
          <div className={`mt-2 h-1 rounded-full ${s.bar}`} />
        </div>
      </div>

      {footer && <div className="mt-3">{footer}</div>}
    </motion.div>
  )
}
