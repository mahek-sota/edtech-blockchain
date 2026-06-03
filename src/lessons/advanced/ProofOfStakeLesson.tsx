// Advanced Lesson 3 - Proof of Stake.
//
// Instead of burning energy, validators lock up stake. A proposer is chosen with
// probability proportional to stake, and a block is finalized only when at least
// two-thirds of the staked value attests to it. Validators that act maliciously
// (equivocate) can be slashed - their stake burned - which is the economic
// security that replaces proof-of-work's electricity bill.

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

interface Validator {
  id: string
  name: string
  stake: number
  byzantine: boolean
  slashed: boolean
}

const INITIAL: Validator[] = [
  { id: 'v1', name: 'Alice', stake: 40, byzantine: false, slashed: false },
  { id: 'v2', name: 'Bob', stake: 30, byzantine: false, slashed: false },
  { id: 'v3', name: 'Carol', stake: 20, byzantine: false, slashed: false },
  { id: 'v4', name: 'Dave', stake: 10, byzantine: false, slashed: false },
]

export function ProofOfStakeLesson() {
  const [validators, setValidators] = useState<Validator[]>(INITIAL)
  const [proposer, setProposer] = useState<string | null>(null)
  const [finalized, setFinalized] = useState<boolean | null>(null)
  const [slot, setSlot] = useState(0)
  const markComplete = useProgress((s) => s.markComplete)

  const active = validators.filter((v) => !v.slashed)
  const totalActive = active.reduce((s, v) => s + v.stake, 0)
  const attestingStake = active.filter((v) => !v.byzantine).reduce((s, v) => s + v.stake, 0)
  const threshold = (2 / 3) * totalActive
  const byzantineStake = totalActive - attestingStake

  const runSlot = () => {
    // Choose a proposer weighted by stake.
    let r = Math.random() * totalActive
    let chosen = active[0]?.id ?? null
    for (const v of active) {
      r -= v.stake
      if (r <= 0) {
        chosen = v.id
        break
      }
    }
    setProposer(chosen)
    setFinalized(attestingStake >= threshold)
    setSlot((s) => s + 1)
    markComplete('advanced', 'proof-of-stake')
  }

  const toggleByzantine = (id: string) => {
    setValidators((vs) =>
      vs.map((v) => (v.id === id && !v.slashed ? { ...v, byzantine: !v.byzantine } : v)),
    )
    setFinalized(null)
    setProposer(null)
  }

  const setStake = (id: string, stake: number) => {
    setValidators((vs) => vs.map((v) => (v.id === id ? { ...v, stake } : v)))
    setFinalized(null)
  }

  const slash = (id: string) => {
    setValidators((vs) =>
      vs.map((v) => (v.id === id ? { ...v, stake: 0, slashed: true, byzantine: false } : v)),
    )
    setProposer((p) => (p === id ? null : p))
    setFinalized(null)
    markComplete('advanced', 'proof-of-stake')
  }

  const reset = () => {
    setValidators(INITIAL.map((v) => ({ ...v })))
    setProposer(null)
    setFinalized(null)
    setSlot(0)
  }

  const pct = (v: Validator) => (totalActive > 0 ? (v.stake / totalActive) * 100 : 0)
  const canFinalize = attestingStake >= threshold

  return (
    <Sandbox
      title="Proof of Stake"
      subtitle="No mining rigs - validators put money at stake, and lying gets it burned."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="How is this different from proof-of-work?" defaultOpen>
            <p>
              Proof-of-work buys security with electricity: to attack, you need more
              hardware than everyone else. Proof-of-stake buys it with{' '}
              <strong>capital at risk</strong>: validators lock up the chain's own
              currency, and the protocol can destroy that stake if they misbehave.
              No mining farms, a tiny fraction of the energy.
            </p>
            <p>
              Influence is proportional to stake rather than hash rate - which this
              lesson shows directly: a validator's chance of proposing equals its
              share of the total stake.
            </p>
          </Disclosure>

          <Disclosure q="Why a two-thirds threshold for finality?">
            <p>
              <Term def="The point at which a block is irreversible: undoing it would require destroying an enormous amount of staked value.">Finality</Term>{' '}
              needs a supermajority so that two conflicting blocks can't both be
              finalized. If finalizing required only half, a split could finalize two
              chains at once. Requiring two-thirds guarantees any two finalized sets
              overlap by at least a third - and that overlap can't have voted both
              ways without being caught.
            </p>
            <p>
              The flip side: if more than one-third of stake is malicious or offline,
              the chain simply can't finalize. Push the Byzantine stake past a third
              below and watch finality stall.
            </p>
          </Disclosure>

          <Disclosure q="What is slashing, and why does it work?">
            <p>
              <Term def="Destroying part or all of a validator's stake as punishment for provably malicious behavior, like signing two conflicting blocks.">Slashing</Term>{' '}
              is the teeth behind the rules. Sign two conflicting blocks
              (equivocate), and anyone can submit the proof; the protocol burns your
              stake automatically. Attacking the chain means putting your own money on
              the line to be destroyed.
            </p>
            <p>
              That's the core insight: in proof-of-stake, security comes from making
              attacks <em>expensive to the attacker specifically</em>, not just
              expensive in general. Mark a validator Byzantine, then slash it and
              watch the honest supermajority be restored.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Each{' '}
            <Term def="A participant who locks up stake to help produce and confirm blocks, earning rewards for honest behavior and risking their stake for dishonest behavior.">
              validator
            </Term>{' '}
            locks up <strong>stake</strong>. The chance of being chosen to propose a
            block is proportional to that stake - no hardware race.
          </p>
          <p>
            A block is{' '}
            <Term def="Made irreversible. Requires attestations from at least two-thirds of the total staked value.">
              finalized
            </Term>{' '}
            only when ≥ <strong>2/3</strong> of stake attests. Flip validators to
            Byzantine to withhold their votes; if more than 1/3 do, finality stalls.{' '}
            <Term def="Burning a validator's stake for provable misbehavior.">
              Slash
            </Term>{' '}
            a cheater to burn its stake.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Total stake" value={`${totalActive}`} tone="brand" />
          <Stat label="Attesting" value={`${attestingStake}`} tone={canFinalize ? 'valid' : 'invalid'} />
          <Stat label="Slot" value={`${slot}`} tone="neutral" />
        </div>

        {/* Finality meter */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold uppercase tracking-wider">Attesting stake vs 2/3 threshold</span>
            <span>{attestingStake} / need {Math.ceil(threshold)}</span>
          </div>
          <div className="relative h-5 overflow-hidden rounded-full bg-surface-sunken">
            <motion.div
              animate={{ width: `${totalActive ? (attestingStake / totalActive) * 100 : 0}%` }}
              className={`h-full ${canFinalize ? 'bg-valid' : 'bg-invalid'}`}
            />
            <div
              className="absolute inset-y-0 border-l-2 border-dashed border-ink/60"
              style={{ left: '66.66%' }}
              title="2/3 threshold"
            />
          </div>
          {byzantineStake > 0 && (
            <p className="mt-1 text-[11px] text-red-600">
              {byzantineStake} stake ({((byzantineStake / totalActive) * 100).toFixed(0)}%) is
              Byzantine{byzantineStake > totalActive / 3 ? ' - over 1/3, finality is blocked.' : '.'}
            </p>
          )}
        </div>

        {/* Validators */}
        <div className="space-y-2">
          {validators.map((v) => {
            const isProposer = proposer === v.id
            return (
              <div
                key={v.id}
                className={`rounded-xl border-2 p-3 transition ${
                  v.slashed
                    ? 'border-slate-200 bg-surface-sunken opacity-60'
                    : isProposer
                      ? 'border-brand bg-brand-soft/40'
                      : v.byzantine
                        ? 'border-invalid/50 bg-invalid-soft/40'
                        : 'border-slate-200 bg-surface'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-ink">{v.name}</span>
                    {isProposer && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                        proposer
                      </span>
                    )}
                    {v.slashed && (
                      <span className="rounded-full bg-slate-300 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-600">
                        slashed
                      </span>
                    )}
                    {v.byzantine && !v.slashed && (
                      <span className="rounded-full bg-invalid px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                        byzantine
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {pct(v).toFixed(0)}% chance
                  </span>
                </div>

                {/* Stake bar */}
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
                  <div
                    className={`h-full ${v.byzantine ? 'bg-invalid' : 'bg-brand'}`}
                    style={{ width: `${pct(v)}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">stake</span>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={v.stake}
                      disabled={v.slashed}
                      onChange={(e) => setStake(v.id, Number(e.target.value))}
                      className="w-28 accent-brand"
                    />
                    <span className="w-6 font-mono text-xs font-bold text-ink">{v.stake}</span>
                  </div>
                  <div className="flex gap-1.5">
                    {!v.slashed && (
                      <Button
                        variant="ghost"
                        onClick={() => toggleByzantine(v.id)}
                        className="!px-2.5 !py-1 text-[11px]"
                      >
                        {v.byzantine ? 'Make honest' : 'Make Byzantine'}
                      </Button>
                    )}
                    {v.byzantine && !v.slashed && (
                      <Button
                        variant="danger"
                        onClick={() => slash(v.id)}
                        className="!px-2.5 !py-1 text-[11px]"
                      >
                        Slash
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Verdict */}
        {finalized !== null && (
          <motion.div
            key={`${finalized}-${slot}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-xl px-4 py-3 text-center text-sm font-semibold ${
              finalized ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-700'
            }`}
          >
            {finalized
              ? `✓ Block finalized - ${attestingStake}/${totalActive} stake attested (≥ 2/3).`
              : `✗ Not finalized - only ${attestingStake}/${totalActive} attested, below the 2/3 threshold.`}
          </motion.div>
        )}

        <Button variant="primary" onClick={runSlot} disabled={totalActive === 0} className="w-full">
          <CubeIcon /> Run a slot (pick proposer & attest)
        </Button>
      </div>
    </Sandbox>
  )
}

function CubeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.3 7 12 12l8.7-5M12 22V12" />
    </svg>
  )
}
