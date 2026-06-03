// Landing page: a quick pitch plus cards into each track.

import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { TRACKS } from '../content/tracks'
import { ProgressIndicator } from '../components/ProgressIndicator'

export function Home() {
  return (
    <div className="space-y-10">
      <section className="text-center">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl"
        >
          Understand blockchain by{' '}
          <span className="text-brand">touching it</span>.
        </motion.h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-slate-500">
          No walls of text. Change an input and the diagram genuinely recomputes -
          real SHA-256, real proof-of-work, real signatures, all in your browser.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/beginner"
            className="rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-deep"
          >
            Start learning →
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {TRACKS.map((track) => (
          <Link
            key={track.id}
            to={track.path}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{track.label}</h2>
              {track.available ? (
                <ProgressIndicator track={track} />
              ) : (
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">
                  soon
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">{track.tagline}</p>
            {track.lessons.length > 0 && (
              <ul className="mt-3 space-y-1">
                {track.lessons.map((l) => (
                  <li key={l.id} className="text-xs text-slate-400">
                    • {l.title}
                  </li>
                ))}
              </ul>
            )}
            <span className="mt-3 inline-block text-sm font-semibold text-brand opacity-0 transition group-hover:opacity-100">
              Open →
            </span>
          </Link>
        ))}
      </section>
    </div>
  )
}
