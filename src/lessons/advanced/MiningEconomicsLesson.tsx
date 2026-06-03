// Advanced Lesson 2 - Mining Economics (difficulty adjustment).
//
// The network targets a fixed average block time. When hash rate changes, blocks
// arrive too fast or too slow, so every epoch the protocol retargets difficulty
// to pull the average back to target. The retarget is clamped (like Bitcoin's 4x
// limit), so a big hash-rate swing takes a few epochs to absorb - which the
// learner drives by moving the hash-rate slider and advancing epochs.

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const TARGET = 10 // target block time, in "minutes"
const BASE_HASHRATE = 100 // hash-rate units when the slider is at 1×
const INITIAL_WORK = TARGET * BASE_HASHRATE // so 1× hash rate gives a 10-min block
const MAX_FACTOR = 4
const MIN_FACTOR = 0.25
const HISTORY = 14

interface Epoch {
  blockTime: number
  work: number
  mult: number
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

export function MiningEconomicsLesson() {
  const [mult, setMult] = useState(1)
  const [work, setWork] = useState(INITIAL_WORK)
  const [history, setHistory] = useState<Epoch[]>([])
  const markComplete = useProgress((s) => s.markComplete)

  const hashrate = mult * BASE_HASHRATE
  const expectedBlockTime = work / hashrate

  const advance = () => {
    const blockTime = work / hashrate
    setHistory((h) => [...h, { blockTime, work, mult }].slice(-HISTORY))
    const factor = clamp(TARGET / blockTime, MIN_FACTOR, MAX_FACTOR)
    setWork((w) => w * factor)
    markComplete('advanced', 'mining-economics')
  }

  const reset = () => {
    setMult(1)
    setWork(INITIAL_WORK)
    setHistory([])
  }

  const ratio = expectedBlockTime / TARGET
  const verdict =
    ratio > 1.1
      ? { text: 'Blocks too slow - difficulty will drop next epoch.', tone: 'mining' as const }
      : ratio < 0.9
        ? { text: 'Blocks too fast - difficulty will rise next epoch.', tone: 'invalid' as const }
        : { text: 'Block time on target - difficulty barely moves.', tone: 'valid' as const }

  const maxBar = Math.max(TARGET * 2.2, ...history.map((e) => e.blockTime), expectedBlockTime)

  return (
    <Sandbox
      title="Mining Economics"
      subtitle="Hash rate rises and falls, but blocks keep arriving on schedule. Here's the feedback loop."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="Why target a fixed block time at all?" defaultOpen>
            <p>
              A predictable cadence keeps the system stable: it spaces out blocks so
              the network has time to propagate each one (reducing forks), gives a
              steady, predictable issuance of new coins, and sets a reliable rhythm
              for confirmations. Bitcoin aims for ~10 minutes; Ethereum, ~12 seconds.
            </p>
            <p>
              But hash rate is constantly changing as miners join, leave, or upgrade
              hardware. Without adjustment, more miners would mean ever-faster blocks
              and runaway coin issuance.
            </p>
          </Disclosure>

          <Disclosure q="How does the retarget actually work?">
            <p>
              Every epoch (2,016 blocks on Bitcoin, ~two weeks) the protocol compares
              how long those blocks <em>actually</em> took to how long they{' '}
              <em>should</em> have taken, and scales difficulty by that ratio. Too
              fast → difficulty up; too slow → difficulty down. It's a pure negative
              feedback loop with no committee or vote.
            </p>
            <p>
              The adjustment is <strong>clamped</strong> (Bitcoin allows at most a 4×
              change per epoch), which is why a sudden hash-rate spike here takes a
              few epochs to fully absorb. Move the slider hard and step through to see
              difficulty chase the new hash rate.
            </p>
          </Disclosure>

          <Disclosure q="What happens when miners suddenly leave?">
            <p>
              Difficulty was set for the old, higher hash rate, so blocks suddenly
              come much slower - painfully so until the next retarget lowers
              difficulty. This really happened when China banned mining in 2021:
              block times stretched out, then the largest-ever downward adjustment
              brought them back to ~10 minutes.
            </p>
            <p>
              Drag the slider below 1× and advance an epoch to feel the slowdown, then
              watch difficulty fall to compensate.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            The network wants a block every <strong>{TARGET} minutes</strong>. Block
            time is just{' '}
            <Term def="The total work required to find a block, divided by how many hashes per second the network computes. More work or fewer miners = slower blocks.">
              difficulty ÷ hash rate
            </Term>
            , so changing either throws the timing off.
          </p>
          <p>
            Move the <strong>hash rate</strong> slider and the expected block time
            shifts immediately. Advance an epoch and{' '}
            <Term def="The periodic recalculation that scales difficulty by (target time ÷ actual time), clamped to at most a 4× change, to restore the target block time.">
              difficulty retargets
            </Term>{' '}
            to push block time back toward {TARGET}.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Hash rate" value={`${mult}×`} tone="brand" />
          <Stat label="Difficulty" value={Math.round(work).toLocaleString()} tone="mining" />
          <Stat
            label="Block time"
            value={`${expectedBlockTime.toFixed(1)}m`}
            tone={ratio > 1.1 ? 'mining' : ratio < 0.9 ? 'invalid' : 'valid'}
          />
        </div>

        {/* Hash-rate slider */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Network hash rate
            </label>
            <span className="font-mono text-sm font-bold text-brand-deep">{mult}× ({hashrate} H/s)</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={10}
            step={0.25}
            value={mult}
            onChange={(e) => setMult(Number(e.target.value))}
            className="mt-2 w-full accent-brand"
          />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>fewer miners</span>
            <span>more miners</span>
          </div>
        </div>

        {/* Block-time chart vs target */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold uppercase tracking-wider">Block time per epoch</span>
            <span>dashed line = {TARGET}m target</span>
          </div>
          <div className="relative flex h-40 items-end gap-1 rounded-xl border border-slate-200 bg-surface-muted p-3">
            {/* target line */}
            <div
              className="pointer-events-none absolute inset-x-3 border-t-2 border-dashed border-brand/50"
              style={{ bottom: `calc(0.75rem + ${(TARGET / maxBar) * 100}% )` }}
            />
            {history.length === 0 ? (
              <span className="m-auto text-xs italic text-slate-400">
                Advance an epoch to record a block time.
              </span>
            ) : (
              history.map((e, i) => {
                const onTarget = Math.abs(e.blockTime - TARGET) < TARGET * 0.1
                return (
                  <motion.div
                    key={i}
                    initial={{ height: 0 }}
                    animate={{ height: `${(e.blockTime / maxBar) * 100}%` }}
                    className={`flex-1 rounded-t ${
                      onTarget ? 'bg-valid' : e.blockTime > TARGET ? 'bg-mining' : 'bg-invalid'
                    }`}
                    title={`${e.blockTime.toFixed(1)}m at ${e.mult}×`}
                  />
                )
              })
            )}
            {/* live next bar (current expected) */}
            <motion.div
              animate={{ height: `${(expectedBlockTime / maxBar) * 100}%` }}
              className="flex-1 rounded-t bg-brand/40 ring-2 ring-brand"
              title={`next: ${expectedBlockTime.toFixed(1)}m`}
            />
          </div>
        </div>

        <div className={`rounded-xl px-4 py-2 text-center text-sm font-semibold ${
          verdict.tone === 'valid'
            ? 'bg-valid-soft text-emerald-700'
            : verdict.tone === 'mining'
              ? 'bg-mining-soft text-amber-700'
              : 'bg-invalid-soft text-red-700'
        }`}>
          {verdict.text}
        </div>

        <Button variant="primary" onClick={advance} className="w-full">
          <ClockIcon /> Advance one epoch (retarget difficulty)
        </Button>
      </div>
    </Sandbox>
  )
}

function ClockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}
