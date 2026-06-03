// Generic track layout used by every real track: a lesson list on the left
// (with progress) and the active lesson's sandbox on the right. The Beginner
// track wires real lesson components in; future tracks follow the same shape.

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { TrackId } from '../store/progress'
import { useProgress } from '../store/progress'
import { getTrack } from '../content/tracks'
import { ProgressIndicator } from '../components/ProgressIndicator'

// Stable empty reference - see ProgressIndicator: a fresh `[]` per render would
// spin Zustand v5's snapshot comparison into an infinite update loop.
const EMPTY: string[] = []

export function TrackPage({
  trackId,
  lessons,
}: {
  trackId: TrackId
  /** Map of lessonId -> render function. */
  lessons: Record<string, () => JSX.Element>
}) {
  const track = getTrack(trackId)
  const completed = useProgress((s) => s.completed[trackId] ?? EMPTY)
  const [activeId, setActiveId] = useState(track.lessons[0]?.id)

  const Active = activeId ? lessons[activeId] : undefined

  return (
    <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="mb-3">
          <p className="text-sm text-slate-500">{track.tagline}</p>
          <div className="mt-2">
            <ProgressIndicator track={track} />
          </div>
        </div>
        <ol className="space-y-1.5">
          {track.lessons.map((lesson, i) => {
            const isActive = lesson.id === activeId
            const isDone = completed.includes(lesson.id)
            return (
              <li key={lesson.id}>
                <button
                  onClick={() => setActiveId(lesson.id)}
                  className={`group flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    isActive
                      ? 'border-brand bg-brand-soft/50'
                      : 'border-transparent hover:bg-surface-muted'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                      isDone
                        ? 'bg-valid text-white'
                        : isActive
                          ? 'bg-brand text-white'
                          : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isDone ? '✓' : i + 1}
                  </span>
                  <span>
                    <span
                      className={`block text-sm font-semibold ${
                        isActive ? 'text-brand-deep' : 'text-ink'
                      }`}
                    >
                      {lesson.title}
                    </span>
                    <span className="block text-xs leading-snug text-slate-400">
                      {lesson.blurb}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </aside>

      <div>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {Active ? <Active /> : null}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
