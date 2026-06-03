// Use Case 2 - Supply-chain provenance.
//
// Each custody handoff (harvest → processing → shipping → retail) is hashed with
// the previous step's hash, forming a tamper-evident trail. The current tip is
// compared against an "anchored" fingerprint (the version published to a chain):
// editing any past step changes the tip and is flagged, while legitimately adding
// a step is allowed and can be re-anchored. Real SHA-256 throughout.

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { hashString, shortHash } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

interface Event {
  stage: string
  actor: string
  location: string
}

const GENESIS = '0'.repeat(64)

const INITIAL: Event[] = [
  { stage: 'Harvest', actor: 'Green Farm Co-op', location: 'Nyeri, Kenya' },
  { stage: 'Processing', actor: 'BeanWorks', location: 'Mombasa' },
  { stage: 'Shipping', actor: 'OceanFreight', location: 'Rotterdam' },
  { stage: 'Retail', actor: 'City Roasters', location: 'Berlin' },
]

function chainTip(events: Event[]): { hashes: string[]; tip: string } {
  const hashes: string[] = []
  let prev = GENESIS
  events.forEach((e, i) => {
    const h = hashString(`${i}|${e.stage}|${e.actor}|${e.location}|${prev}`)
    hashes.push(h)
    prev = h
  })
  return { hashes, tip: prev }
}

const sameEvent = (a: Event, b: Event) =>
  a.stage === b.stage && a.actor === b.actor && a.location === b.location

export function SupplyChainLesson() {
  const [events, setEvents] = useState<Event[]>(INITIAL)
  const [anchored, setAnchored] = useState<Event[]>(INITIAL)
  const markComplete = useProgress((s) => s.markComplete)

  const { hashes, tip } = useMemo(() => chainTip(events), [events])
  const anchoredTip = useMemo(() => chainTip(anchored).tip, [anchored])

  // Classify each row vs the anchored (published) record.
  const status = events.map((e, i) => {
    if (i >= anchored.length) return 'new' as const
    return sameEvent(e, anchored[i]) ? 'intact' : 'altered'
  })
  const altered = status.includes('altered') || events.length < anchored.length
  const hasNew = status.includes('new')
  const verified = tip === anchoredTip

  const edit = (i: number, field: keyof Event, value: string) => {
    setEvents((evs) => evs.map((e, j) => (j === i ? { ...e, [field]: value } : e)))
    markComplete('use-cases', 'supply-chain')
  }

  const addStep = () => {
    setEvents((evs) => [...evs, { stage: 'New step', actor: '', location: '' }])
    markComplete('use-cases', 'supply-chain')
  }

  const reanchor = () => setAnchored(events.map((e) => ({ ...e })))

  const reset = () => {
    setEvents(INITIAL.map((e) => ({ ...e })))
    setAnchored(INITIAL.map((e) => ({ ...e })))
  }

  return (
    <Sandbox
      title="Supply-chain Provenance"
      subtitle="Every handoff is hashed onto the last - so the history of a product can't be quietly rewritten."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="Why put a supply chain on a blockchain?" defaultOpen>
            <p>
              Goods pass through many hands - farms, processors, shippers, retailers -
              and traditionally each keeps its own records. That makes fraud easy: a
              document can be back-dated or forged, and counterfeits slip in. A shared,
              <strong> tamper-evident</strong> ledger means every handoff is recorded
              once, visibly, and can't be silently altered later.
            </p>
            <p>
              Anyone scanning the product can trace it back to its origin and trust
              that the trail wasn't doctored - useful for food safety, conflict-free
              sourcing, luxury authenticity, and drug pedigrees.
            </p>
          </Disclosure>

          <Disclosure q="How does hashing make it tamper-evident?">
            <p>
              Each step's record includes the hash of the step before it - the same
              chaining you saw in the Beginner track. Change an early record and its
              hash changes, which breaks every hash after it, so the final{' '}
              <Term def="The hash of the last step - a single fingerprint for the entire history. Published (anchored) to a blockchain, it lets anyone detect a changed record.">
                provenance hash
              </Term>{' '}
              no longer matches the value anchored on-chain. Try editing the Harvest
              row and watch the chain flag it.
            </p>
            <p>
              Adding a genuine new step is fine - you simply re-anchor the new tip. The
              point is that <em>silent</em> edits to history are impossible to hide.
            </p>
          </Disclosure>

          <Disclosure q="What can't the blockchain guarantee?">
            <p>
              It guarantees the <em>record</em> wasn't changed - not that the record
              was true when written. If someone scans a fake bag of coffee as genuine
              at the farm, the chain faithfully preserves that lie. This is the
              "oracle problem": the link between physical goods and digital records
              still depends on honest people and tamper-proof tags.
            </p>
            <p>
              So blockchains make provenance <strong>auditable and immutable</strong>,
              which is a big step - but they don't remove the need to trust the
              sensors and people at the edges.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Each custody step is hashed together with the{' '}
            <Term def="The hash of the previous step. Chaining each record onto the last makes the whole history tamper-evident.">
              previous step's hash
            </Term>
            , so the records form a chain - exactly like blocks.
          </p>
          <p>
            The final hash is{' '}
            <Term def="Publishing the provenance hash to a blockchain so it can't be changed. Later, anyone can recompute the trail and check it still matches.">
              anchored
            </Term>{' '}
            on-chain. Edit any past step and the recomputed hash stops matching - the
            tampering is caught. Add a real step and re-anchor to extend the trail.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-4">
        {/* Anchor status */}
        <div
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
            altered
              ? 'bg-invalid-soft text-red-700'
              : hasNew
                ? 'bg-mining-soft text-amber-700'
                : 'bg-valid-soft text-emerald-700'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {altered
                ? '✗ Record altered - provenance hash no longer matches the anchored value.'
                : hasNew
                  ? '● New step(s) not yet anchored.'
                  : '✓ Provenance verified - matches the anchored hash.'}
            </span>
            {(altered || hasNew) && (
              <Button variant={altered ? 'danger' : 'amber'} onClick={reanchor} className="!px-3 !py-1 text-xs">
                Re-anchor on chain
              </Button>
            )}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div>anchored: {shortHash(anchoredTip, 6)}</div>
            <div className={verified ? '' : 'font-bold text-red-700'}>current: {shortHash(tip, 6)}</div>
          </div>
        </div>

        {/* Provenance timeline */}
        <div className="space-y-2">
          <AnimatePresence>
            {events.map((e, i) => (
              <motion.div
                key={i}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl border-2 p-3 ${
                  status[i] === 'altered'
                    ? 'border-invalid bg-invalid-soft/40'
                    : status[i] === 'new'
                      ? 'border-mining bg-mining-soft/30'
                      : 'border-slate-200 bg-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                    <input
                      value={e.stage}
                      onChange={(ev) => edit(i, 'stage', ev.target.value)}
                      className="w-32 rounded border border-transparent bg-transparent px-1 text-sm font-bold text-ink outline-none focus:border-slate-200 focus:bg-white"
                    />
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{shortHash(hashes[i], 4)}</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Field label="Actor" value={e.actor} onChange={(v) => edit(i, 'actor', v)} />
                  <Field label="Location" value={e.location} onChange={(v) => edit(i, 'location', v)} />
                </div>
                {status[i] === 'altered' && (
                  <p className="mt-1.5 text-[11px] font-medium text-red-600">
                    Differs from the anchored record.
                  </p>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <Button variant="ghost" onClick={addStep} className="w-full">
          + Add custody step
        </Button>
      </div>
    </Sandbox>
  )
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
    </div>
  )
}
