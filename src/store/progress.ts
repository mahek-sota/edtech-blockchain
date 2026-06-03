// Per-track progress, persisted to localStorage so a returning learner keeps
// their place. Lessons mark themselves complete the first time the learner
// performs the core interaction (e.g. successfully mines a block).

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type TrackId = 'beginner' | 'intermediate' | 'advanced' | 'use-cases'

interface ProgressState {
  /** completed[track] = Set-like record of completed lesson ids. */
  completed: Record<string, string[]>
  markComplete: (track: TrackId, lessonId: string) => void
  isComplete: (track: TrackId, lessonId: string) => boolean
  countComplete: (track: TrackId) => number
  reset: (track?: TrackId) => void
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      completed: {},
      markComplete: (track, lessonId) =>
        set((state) => {
          const existing = state.completed[track] ?? []
          if (existing.includes(lessonId)) return state
          return {
            completed: { ...state.completed, [track]: [...existing, lessonId] },
          }
        }),
      isComplete: (track, lessonId) =>
        (get().completed[track] ?? []).includes(lessonId),
      countComplete: (track) => (get().completed[track] ?? []).length,
      reset: (track) =>
        set((state) => {
          if (!track) return { completed: {} }
          const next = { ...state.completed }
          delete next[track]
          return { completed: next }
        }),
    }),
    { name: 'learn-blockchain-progress' },
  ),
)
