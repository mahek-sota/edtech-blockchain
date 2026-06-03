// Use Case 1 - Payments & Settlement.
//
// A side-by-side cross-border payment: the traditional correspondent-banking
// route (several intermediaries, each taking a cut and a day) versus direct
// on-chain settlement (one hop, minutes, a flat network fee). The learner sets
// an amount and steps the payment through both lanes to compare what arrives,
// how long it takes, and how much is skimmed along the way.

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

interface Hop {
  label: string
  detail: string
  fee: (amt: number) => number
  addDays: number
  addMinutes: number
}

const TRADITIONAL: Hop[] = [
  { label: 'Your bank', detail: 'initiates wire', fee: () => 0, addDays: 0, addMinutes: 0 },
  { label: 'Correspondent bank', detail: 'routes via SWIFT', fee: () => 25, addDays: 1, addMinutes: 0 },
  { label: 'FX intermediary', detail: 'converts currency', fee: (a) => a * 0.02, addDays: 1, addMinutes: 0 },
  { label: "Recipient's bank", detail: 'credits account', fee: () => 15, addDays: 1, addMinutes: 0 },
]

const ONCHAIN: Hop[] = [
  { label: 'Your wallet', detail: 'signs & broadcasts', fee: () => 0, addDays: 0, addMinutes: 0 },
  { label: 'Network', detail: 'confirms the block', fee: () => 0.5, addDays: 0, addMinutes: 10 },
  { label: "Recipient's wallet", detail: 'funds settled', fee: () => 0, addDays: 0, addMinutes: 0 },
]

function laneTotals(hops: Hop[], amount: number, upto: number) {
  let fee = 0
  let days = 0
  let minutes = 0
  for (let i = 0; i <= Math.min(upto, hops.length - 1); i++) {
    fee += hops[i].fee(amount)
    days += hops[i].addDays
    minutes += hops[i].addMinutes
  }
  return { fee, days, minutes }
}

export function PaymentsLesson() {
  const [amount, setAmount] = useState(1000)
  const [stepIdx, setStepIdx] = useState(0)
  const markComplete = useProgress((s) => s.markComplete)

  const maxSteps = Math.max(TRADITIONAL.length, ONCHAIN.length)
  const done = stepIdx >= maxSteps - 1

  const next = () => {
    setStepIdx((s) => Math.min(s + 1, maxSteps - 1))
    markComplete('use-cases', 'payments')
  }
  const reset = () => setStepIdx(0)
  const resetAll = () => {
    setAmount(1000)
    setStepIdx(0)
  }

  const trad = laneTotals(TRADITIONAL, amount, stepIdx)
  const chain = laneTotals(ONCHAIN, amount, stepIdx)
  const tradTime = `${laneTotals(TRADITIONAL, amount, TRADITIONAL.length - 1).days} days`
  const chainTime = `${laneTotals(ONCHAIN, amount, ONCHAIN.length - 1).minutes} min`

  return (
    <Sandbox
      title="Payments & Settlement"
      subtitle="The same transfer, two rails: a chain of banks versus settling directly on-chain."
      onReset={resetAll}
      deepDive={
        <DeepDive>
          <Disclosure q="Why does a normal cross-border payment take days?" defaultOpen>
            <p>
              Banks don't share one ledger. A wire hops between{' '}
              <strong>correspondent banks</strong> that each keep their own books and
              must reconcile with one another, often across time zones and cut-off
              windows. Each hop adds a fee and a delay, and the money is effectively
              in limbo until every institution agrees it has settled.
            </p>
            <p>
              "Settlement" is the moment the transfer becomes final and irreversible.
              In the traditional system that can take days; until then it can still be
              reversed or fail.
            </p>
          </Disclosure>

          <Disclosure q="What does a blockchain actually change?">
            <p>
              Everyone reads and writes the <strong>same</strong> ledger, so there are
              no intermediaries to reconcile. Once a transaction is confirmed in a
              block (and buried under a few more), it's settled - globally, the same
              for everyone, around the clock. No bank holidays, no correspondent
              chain.
            </p>
            <p>
              That's why the on-chain lane here has one hop and a flat fee that doesn't
              scale with the amount: you're paying for block space, not a percentage of
              the value moved.
            </p>
          </Disclosure>

          <Disclosure q="So is it always better?">
            <p>
              Not unconditionally. Public chains can have volatile fees when busy, the
              currency itself may be volatile, and a final, irreversible transfer means
              no chargebacks if you're scammed. Regulation, on/off-ramps, and user
              experience are still genuine hurdles.
            </p>
            <p>
              The honest takeaway: blockchains remove intermediaries and settlement
              delay, which is transformative for some payments (cross-border, large
              settlements) and overkill for others (buying coffee).
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Sending money abroad the traditional way means hopping through several{' '}
            <Term def="Banks that hold accounts for each other to pass payments along when the sender's and receiver's banks have no direct relationship. Each adds a fee and a delay.">
              correspondent banks
            </Term>
            , each taking a fee and a day.
          </p>
          <p>
            On a blockchain, both parties share one ledger, so the payment{' '}
            <Term def="The point when a transfer is final and irreversible. On-chain this takes minutes; through banks it can take days.">
              settles
            </Term>{' '}
            in a single hop. Step the payment through both lanes and compare what
            arrives.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Amount to send
            </label>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-slate-400">$</span>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => {
                  setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))
                  setStepIdx(0)
                }}
                className="w-32 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Bank time" value={tradTime} tone="invalid" />
            <Stat label="On-chain time" value={chainTime} tone="valid" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Lane
            title="Traditional banking"
            tone="invalid"
            hops={TRADITIONAL}
            amount={amount}
            stepIdx={stepIdx}
            received={amount - trad.fee}
            fee={trad.fee}
            timeLabel={`${trad.days} day${trad.days === 1 ? '' : 's'}`}
          />
          <Lane
            title="On-chain settlement"
            tone="valid"
            hops={ONCHAIN}
            amount={amount}
            stepIdx={stepIdx}
            received={amount - chain.fee}
            fee={chain.fee}
            timeLabel={`${chain.minutes} min`}
          />
        </div>

        {done && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-brand-soft/50 px-4 py-3 text-center text-sm font-semibold text-brand-deep"
          >
            On ${amount}: banks delivered ${(amount - trad.fee).toFixed(2)} in {tradTime}; on-chain
            delivered ${(amount - chain.fee).toFixed(2)} in {chainTime}.
          </motion.div>
        )}

        <div className="flex gap-2">
          <Button variant="primary" onClick={next} disabled={done} className="flex-1">
            {done ? 'Settled' : 'Advance one hop →'}
          </Button>
          <Button variant="ghost" onClick={reset}>
            Replay
          </Button>
        </div>
      </div>
    </Sandbox>
  )
}

function Lane({
  title,
  tone,
  hops,
  amount,
  stepIdx,
  received,
  fee,
  timeLabel,
}: {
  title: string
  tone: 'valid' | 'invalid'
  hops: Hop[]
  amount: number
  stepIdx: number
  received: number
  fee: number
  timeLabel: string
}) {
  const reached = Math.min(stepIdx, hops.length - 1)
  const settled = stepIdx >= hops.length - 1
  return (
    <div className={`rounded-2xl border-2 p-3 ${tone === 'valid' ? 'border-valid/40' : 'border-invalid/40'}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-bold text-ink">{title}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
            settled
              ? tone === 'valid'
                ? 'bg-valid-soft text-emerald-700'
                : 'bg-invalid-soft text-red-700'
              : 'bg-slate-100 text-slate-400'
          }`}
        >
          {settled ? 'settled' : 'in transit'}
        </span>
      </div>

      <div className="space-y-1.5">
        {hops.map((h, i) => {
          const state = i < reached ? 'done' : i === reached ? 'active' : 'todo'
          const hopFee = h.fee(amount)
          return (
            <div
              key={i}
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                state === 'active'
                  ? 'bg-brand-soft/50'
                  : state === 'done'
                    ? 'bg-surface-sunken'
                    : 'opacity-50'
              }`}
            >
              <span
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                  state === 'todo' ? 'bg-slate-200 text-slate-500' : 'bg-brand text-white'
                }`}
              >
                {state === 'done' ? '✓' : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-ink">{h.label}</div>
                <div className="truncate text-[10px] text-slate-400">{h.detail}</div>
              </div>
              {hopFee > 0 && (
                <span className="shrink-0 font-mono text-[11px] text-red-600">
                  -${hopFee.toFixed(2)}
                </span>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-center">
        <div>
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Fees</div>
          <div className="font-mono text-sm font-bold text-red-600">${fee.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {settled ? 'Received' : 'Time so far'}
          </div>
          <div className={`font-mono text-sm font-bold ${settled ? 'text-emerald-700' : 'text-ink'}`}>
            {settled ? `$${received.toFixed(2)}` : timeLabel}
          </div>
        </div>
      </div>
    </div>
  )
}
