// A subtle per-track progress indicator: a row of dots, filled as lessons are
// completed. Used in the track sidebar.

import { motion } from 'framer-motion'
import { useProgress } from '../store/progress'
import type { TrackMeta } from '../content/tracks'

// Stable empty reference: returning a fresh `[]` from the selector would make
// Zustand v5 see a new snapshot every render and loop forever.
const EMPTY: string[] = []

export function ProgressIndicator({ track }: { track: TrackMeta }) {
  const completed = useProgress((s) => s.completed[track.id] ?? EMPTY)
  const total = track.lessons.length
  const done = track.lessons.filter((l) => completed.includes(l.id)).length

  if (total === 0) return null

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1">
        {track.lessons.map((l) => {
          const isDone = completed.includes(l.id)
          return (
            <motion.span
              key={l.id}
              initial={false}
              animate={{ scale: isDone ? 1 : 0.85 }}
              className={`h-2 w-2 rounded-full ${
                isDone ? 'bg-valid' : 'bg-slate-200'
              }`}
              title={l.title}
            />
          )
        })}
      </div>
      <span className="text-[11px] font-medium tabular-nums text-slate-400">
        {done}/{total}
      </span>
    </div>
  )
}
