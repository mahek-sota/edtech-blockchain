// Intermediate Lesson 3 - Merkle Trees.
//
// Four transactions are hashed into leaves and combined pairwise up to a single
// Merkle root. Selecting a transaction highlights its proof: the handful of
// sibling hashes needed to recompute the root and prove membership without
// seeing the other transactions. Editing any transaction changes the root live.

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  buildMerkleTree,
  merkleProof,
  verifyMerkleProof,
  hashString,
  shortHash,
} from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const INITIAL = ['Alice → Bob: 5', 'Bob → Carol: 3', 'Carol → Dave: 1', 'Dave → Erin: 2']

export function MerkleTreeLesson() {
  const [txs, setTxs] = useState<string[]>(INITIAL)
  const [selected, setSelected] = useState(0)
  const markComplete = useProgress((s) => s.markComplete)

  const tree = useMemo(() => buildMerkleTree(txs), [txs])
  const proof = useMemo(() => merkleProof(tree.levels, selected), [tree.levels, selected])
  const leafHash = hashString(txs[selected])
  const verified = verifyMerkleProof(leafHash, proof, tree.root)

  // Indices of the nodes on the recompute path (selected leaf up to the root).
  const pathByLevel = useMemo(() => {
    const out: number[] = []
    let idx = selected
    for (let l = 0; l < tree.levels.length; l++) {
      out.push(idx)
      idx = Math.floor(idx / 2)
    }
    return out
  }, [selected, tree.levels.length])

  const editTx = (i: number, value: string) => {
    setTxs((t) => t.map((x, j) => (j === i ? value : x)))
    markComplete('intermediate', 'merkle')
  }

  const selectTx = (i: number) => {
    setSelected(i)
    markComplete('intermediate', 'merkle')
  }

  const reset = () => {
    setTxs(INITIAL)
    setSelected(0)
  }

  // Internal levels, drawn root-first (top to bottom), leaves handled separately.
  const internalLevels = tree.levels.slice(1).reverse() // [root level, ..., level1]

  return (
    <Sandbox
      title="Merkle Trees"
      subtitle="One small root fingerprints thousands of transactions - and proves any single one."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="Why not just hash all the transactions together?" defaultOpen>
            <p>
              You could - but then proving that <em>one</em> transaction is included
              would force you to download and re-hash <em>all</em> of them. A Merkle
              tree lets you prove membership with just the{' '}
              <strong>siblings along one path</strong>: about log₂(n) hashes.
            </p>
            <p>
              For a block of a million transactions, that's ~20 hashes instead of a
              million. This is what lets a lightweight wallet on your phone verify a
              payment without storing the entire blockchain.
            </p>
          </Disclosure>

          <Disclosure q="How does a Merkle proof actually work?">
            <p>
              Start with the leaf you care about. Combine it with its sibling to get
              the parent, combine that with <em>its</em> sibling, and so on up the
              tree. If the value you end up with equals the known Merkle root, the
              leaf must have been part of the tree - any change anywhere would have
              produced a different root.
            </p>
            <p>
              The order matters: each sibling is hashed on its correct left/right
              side, which is why the proof records a position for every step. Watch
              the highlighted path do exactly this above.
            </p>
          </Disclosure>

          <Disclosure q="Where is the root stored?">
            <p>
              In the block header. A block doesn't cram every transaction into the
              part that gets hashed for mining - it puts just the 32-byte Merkle root
              there. That single value commits to every transaction in the block at
              once.
            </p>
            <p>
              So tampering with any transaction changes the root, which changes the
              block's hash, which (as the Beginner track showed) breaks the entire
              chain after it. The Merkle root is the bridge between this lesson and
              proof-of-work.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Each transaction is hashed into a{' '}
            <Term def="A bottom node of the tree: the hash of a single transaction.">
              leaf
            </Term>
            . Leaves are hashed together in pairs, then those results in pairs, until
            a single{' '}
            <Term def="The single hash at the top of the tree. It fingerprints every transaction below it - change any one and the root changes.">
              Merkle root
            </Term>{' '}
            remains.
          </p>
          <p>
            Click a transaction to see its{' '}
            <Term def="The minimal set of sibling hashes needed to recompute the root from one leaf - proving that leaf is in the tree without revealing the others.">
              Merkle proof
            </Term>
            : the <span className="font-semibold text-brand-deep">path</span> up to
            the root and the{' '}
            <span className="font-semibold text-amber-600">sibling hashes</span> it
            needs. Edit any transaction and the root recomputes.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        {/* Tree: root at top, internal nodes, then leaves */}
        <div className="space-y-2 overflow-x-auto pb-1">
          {internalLevels.map((level, rowFromTop) => {
            // True level index in tree.levels (0 = leaves ... top = root).
            const levelIdx = tree.levels.length - 1 - rowFromTop
            return (
              <div key={levelIdx} className="flex justify-center gap-2">
                {level.map((h, i) => {
                  const onPath = pathByLevel[levelIdx] === i
                  const isRoot = levelIdx === tree.levels.length - 1
                  // Is this node the proof sibling at its level?
                  const pathIdx = pathByLevel[levelIdx]
                  const isSibling =
                    !onPath &&
                    (i === pathIdx - 1 || i === pathIdx + 1) &&
                    Math.floor(i / 2) === Math.floor(pathIdx / 2)
                  return (
                    <Node
                      key={i}
                      hash={h}
                      label={isRoot ? 'ROOT' : undefined}
                      tone={isRoot ? 'root' : onPath ? 'path' : isSibling ? 'sibling' : 'idle'}
                    />
                  )
                })}
              </div>
            )
          })}

          {/* Leaves = the transactions themselves */}
          <div className="flex justify-center gap-2 pt-1">
            {txs.map((tx, i) => {
              const onPath = selected === i
              const isSibling =
                !onPath && Math.floor(i / 2) === Math.floor(selected / 2)
              return (
                <LeafCard
                  key={i}
                  index={i}
                  value={tx}
                  hash={hashString(tx)}
                  tone={onPath ? 'path' : isSibling ? 'sibling' : 'idle'}
                  onSelect={() => selectTx(i)}
                  onChange={(v) => editTx(i, v)}
                />
              )
            })}
          </div>
        </div>

        {/* Proof panel */}
        <div className="rounded-2xl border border-slate-200 bg-surface p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-ink">
              Proof for transaction #{selected}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                verified ? 'bg-valid-soft text-emerald-700' : 'bg-invalid-soft text-red-700'
              }`}
            >
              {verified ? 'root matches ✓' : 'mismatch ✗'}
            </span>
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Recompute the root from leaf #{selected} using only these{' '}
            {proof.length} sibling hash{proof.length === 1 ? '' : 'es'}:
          </p>
          <ol className="space-y-1.5">
            <li className="flex items-center gap-2 text-xs">
              <StepBadge>leaf</StepBadge>
              <span className="font-mono text-ink-soft">{shortHash(leafHash, 6)}</span>
            </li>
            {proof.map((step, i) => (
              <li key={i} className="flex items-center gap-2 text-xs">
                <StepBadge tone="sibling">{step.position}</StepBadge>
                <span className="font-mono text-amber-700">{shortHash(step.hash, 6)}</span>
                <span className="text-slate-400">
                  hash on the {step.position}
                </span>
              </li>
            ))}
            <li className="flex items-center gap-2 border-t border-slate-100 pt-2 text-xs">
              <StepBadge tone="root">root</StepBadge>
              <span className="font-mono font-semibold text-emerald-700">
                {shortHash(tree.root, 6)}
              </span>
            </li>
          </ol>
        </div>
      </div>
    </Sandbox>
  )
}

type Tone = 'idle' | 'path' | 'sibling' | 'root'

const toneStyles: Record<Tone, string> = {
  idle: 'border-slate-200 bg-surface-sunken text-slate-400',
  path: 'border-brand bg-brand-soft text-brand-deep',
  sibling: 'border-mining bg-mining-soft text-amber-700',
  root: 'border-valid bg-valid-soft text-emerald-700',
}

function Node({ hash, label, tone }: { hash: string; label?: string; tone: Tone }) {
  return (
    <motion.div
      key={hash}
      initial={{ opacity: 0.4 }}
      animate={{ opacity: 1 }}
      className={`min-w-[64px] rounded-lg border-2 px-2 py-1 text-center font-mono text-[10px] ${toneStyles[tone]}`}
    >
      {label && <div className="text-[8px] font-bold uppercase tracking-wider">{label}</div>}
      {shortHash(hash, 3)}
    </motion.div>
  )
}

function LeafCard({
  index,
  value,
  hash,
  tone,
  onSelect,
  onChange,
}: {
  index: number
  value: string
  hash: string
  tone: Tone
  onSelect: () => void
  onChange: (v: string) => void
}) {
  return (
    <div className={`w-[120px] shrink-0 rounded-lg border-2 p-1.5 ${toneStyles[tone]}`}>
      <button
        onClick={onSelect}
        className="mb-1 block w-full text-left text-[9px] font-bold uppercase tracking-wider"
      >
        tx #{index}
      </button>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onSelect}
        spellCheck={false}
        className="w-full rounded border border-white/60 bg-white/80 px-1.5 py-1 text-[11px] text-ink outline-none focus:ring-2 focus:ring-brand/30"
        aria-label={`Transaction ${index}`}
      />
      <div className="mt-1 truncate text-center font-mono text-[9px] opacity-70">
        {shortHash(hash, 3)}
      </div>
    </div>
  )
}

function StepBadge({
  children,
  tone = 'leaf',
}: {
  children: React.ReactNode
  tone?: 'leaf' | 'sibling' | 'root'
}) {
  const styles = {
    leaf: 'bg-brand-soft text-brand-deep',
    sibling: 'bg-mining-soft text-amber-700',
    root: 'bg-valid-soft text-emerald-700',
  }[tone]
  return (
    <span className={`w-12 shrink-0 rounded px-1.5 py-0.5 text-center text-[9px] font-bold uppercase ${styles}`}>
      {children}
    </span>
  )
}
