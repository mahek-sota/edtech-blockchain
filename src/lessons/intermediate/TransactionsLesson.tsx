// Intermediate Lesson 4 - Transactions (the UTXO model).
//
// The learner spends Alice's coins the way a real Bitcoin-style chain does: not
// by subtracting from a balance, but by consuming whole unspent outputs (UTXOs)
// and creating new ones - a payment to Bob plus change back to Alice, with the
// leftover going to the miner as a fee. Picking inputs and an amount builds a
// live transaction; sending it rewrites the UTXO set.

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

interface Utxo {
  id: string
  amount: number
}

const FEE = 1
const INITIAL: Utxo[] = [
  { id: 'utxo-1', amount: 5 },
  { id: 'utxo-2', amount: 3 },
  { id: 'utxo-3', amount: 8 },
]

export function TransactionsLesson() {
  const [utxos, setUtxos] = useState<Utxo[]>(INITIAL)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [amount, setAmount] = useState(6)
  const [bobReceived, setBobReceived] = useState<Utxo[]>([])
  const [counter, setCounter] = useState(4)
  const markComplete = useProgress((s) => s.markComplete)

  const balance = utxos.reduce((s, u) => s + u.amount, 0)
  const inputTotal = utxos
    .filter((u) => selected.has(u.id))
    .reduce((s, u) => s + u.amount, 0)

  const required = amount + FEE
  const change = inputTotal - required
  const valid = amount > 0 && selected.size > 0 && change >= 0

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const send = () => {
    if (!valid) return
    const remaining = utxos.filter((u) => !selected.has(u.id))
    const created: Utxo[] = []
    if (change > 0) created.push({ id: `utxo-${counter}`, amount: change })
    setUtxos([...remaining, ...created])
    setBobReceived((b) => [...b, { id: `bob-${counter}`, amount }])
    setCounter((c) => c + 1)
    setSelected(new Set())
    markComplete('intermediate', 'transactions')
  }

  const reset = () => {
    setUtxos(INITIAL)
    setSelected(new Set())
    setAmount(6)
    setBobReceived([])
    setCounter(4)
  }

  return (
    <Sandbox
      title="Transactions"
      subtitle="Coins aren't a balance you subtract from - they're discrete outputs you spend whole."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What is a UTXO, and why not just use balances?" defaultOpen>
            <p>
              A <Term def="Unspent Transaction Output: a discrete chunk of coin created by a past transaction and not yet spent. Your wallet balance is just the sum of all UTXOs you can unlock.">UTXO</Term>{' '}
              is like a physical coin or bill of a specific denomination. You don't
              have a single balance the network edits up and down; you have a pile of
              outputs. To pay someone you hand over whole outputs and receive change,
              exactly like paying $7 with a $10 bill.
            </p>
            <p>
              This model makes verification simple and parallel: a transaction is
              valid if its inputs exist, are unspent, and are correctly signed.
              There's no account balance to lock and update, which helps the network
              check many transactions at once.
            </p>
          </Disclosure>

          <Disclosure q="Why is there always change and a fee?">
            <p>
              An output must be spent in full. If you select inputs worth 8 to send
              6, you can't spend "part" of an output - so the transaction creates a
              new output of 1 sent back to you as <strong>change</strong>.
            </p>
            <p>
              The gap between total inputs and total outputs is the{' '}
              <strong>fee</strong>: whatever you don't assign to a recipient or to
              change is claimed by the miner who includes your transaction. Forget to
              leave change and you could accidentally tip an enormous fee.
            </p>
          </Disclosure>

          <Disclosure q="How does this connect to signatures and blocks?">
            <p>
              To spend an input you must sign the transaction with the private key
              that controls it (Lesson 2). The network checks that signature before
              accepting the spend - that's what stops you from spending someone
              else's outputs.
            </p>
            <p>
              Valid transactions get bundled into a block, summarized by a Merkle
              root (Lesson 3), and locked in by proof-of-work (Beginner track).
              Every piece you've learned comes together right here.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Alice doesn't have a "balance" - she owns a set of{' '}
            <Term def="Unspent Transaction Outputs: discrete coins from earlier transactions. Spend them whole; you can't break one in half.">
              unspent outputs
            </Term>
            . Her balance is just their sum.
          </p>
          <p>
            To pay Bob she picks <strong>inputs</strong> that cover the amount, which
            get consumed entirely. The transaction creates new outputs: one to Bob,
            one of <Term def="The leftover sent back to the spender, because outputs must be spent in full.">change</Term>{' '}
            back to Alice, and the remainder is the miner's{' '}
            <Term def="Inputs minus outputs. Whatever you don't assign goes to the miner who confirms the transaction.">
              fee
            </Term>
            .
          </p>
          <p className="text-xs text-slate-400">
            Select inputs, set an amount, and watch the outputs balance. Fee is fixed
            at {FEE} coin here.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Alice's balance" value={`${balance}`} tone="brand" />
          <Stat label="Selected inputs" value={`${inputTotal}`} tone={selected.size ? 'mining' : 'neutral'} />
          <Stat label="Sent to Bob" value={`${bobReceived.reduce((s, b) => s + b.amount, 0)}`} tone="valid" />
        </div>

        {/* Alice's UTXO pool */}
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Alice's unspent outputs · tap to use as inputs
          </div>
          {utxos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-400">
              No outputs left. Reset to start over.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <AnimatePresence>
                {utxos.map((u) => {
                  const on = selected.has(u.id)
                  return (
                    <motion.button
                      key={u.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      onClick={() => toggle(u.id)}
                      className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 transition ${
                        on
                          ? 'border-mining bg-mining-soft'
                          : 'border-slate-200 bg-surface hover:border-brand/40'
                      }`}
                    >
                      <CoinIcon active={on} />
                      <span className="font-mono text-sm font-bold text-ink">{u.amount}</span>
                      <span className="text-[10px] text-slate-400">{u.id}</span>
                    </motion.button>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Build the transaction */}
        <div className="rounded-2xl border border-slate-200 bg-surface p-4">
          <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Pay Bob
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <span className="text-sm text-slate-500">coins</span>
              </div>
            </div>
            <Button variant={valid ? 'primary' : 'ghost'} onClick={send} disabled={!valid}>
              <SendIcon /> Send transaction
            </Button>
          </div>

          {/* Live inputs → outputs breakdown */}
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl bg-surface-sunken p-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Inputs
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-700">
                {inputTotal}
              </div>
              <div className="text-[10px] text-slate-400">
                {selected.size} output{selected.size === 1 ? '' : 's'} consumed
              </div>
            </div>
            <div className="text-slate-300">→</div>
            <div className="space-y-0.5 text-xs">
              <Row label="to Bob" value={amount} tone="text-valid" />
              <Row label="change to Alice" value={Math.max(change, 0)} tone="text-brand-deep" />
              <Row label="miner fee" value={FEE} tone="text-slate-500" />
            </div>
          </div>

          {!valid && (
            <p className="mt-2 text-xs font-medium text-amber-600">
              {selected.size === 0
                ? 'Select one or more outputs to spend.'
                : amount <= 0
                  ? 'Enter an amount greater than zero.'
                  : `Inputs fall short by ${required - inputTotal}. Select more outputs (need ${required} to cover amount + fee).`}
            </p>
          )}
        </div>

        {/* Bob's received outputs */}
        {bobReceived.length > 0 && (
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Bob's new outputs
            </div>
            <div className="flex flex-wrap gap-2">
              {bobReceived.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-2 rounded-xl border-2 border-valid/40 bg-valid-soft px-3 py-2"
                >
                  <CoinIcon active />
                  <span className="font-mono text-sm font-bold text-emerald-700">{b.amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Sandbox>
  )
}

function Row({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className={`font-mono font-bold ${tone}`}>{value}</span>
    </div>
  )
}

function CoinIcon({ active }: { active?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={active ? 'text-amber-600' : 'text-slate-400'}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M9.5 9.5h3.5a1.5 1.5 0 0 1 0 3H9.5h3.5a1.5 1.5 0 0 1 0 3H9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4z" />
    </svg>
  )
}
