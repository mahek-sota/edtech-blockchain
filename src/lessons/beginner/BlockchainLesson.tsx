// Lesson 3 - The Blockchain.
//
// Four blocks, each one's prev-hash pointing at the block before it. Because
// every hash is derived from the previous hash, editing one block's data
// silently rewrites its hash - which breaks the link the NEXT block was relying
// on, and so on down the chain. The learner sees tampering ripple forward, then
// re-mines from the break to repair it.

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { hashBlock, meetsDifficulty, mineBlockAsync, shortHash } from '../../lib/crypto'
import { Block, type BlockStatus } from '../../components/Block'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const GENESIS_PREV = '0'.repeat(64)
const DIFFICULTY = 2
const INITIAL_DATA = ['Genesis block', 'Alice → Bob: 5', 'Bob → Carol: 3', 'Carol → Dave: 1']

interface ChainBlock {
  data: string
  nonce: number
}

interface DerivedBlock {
  hash: string
  prevHash: string
  valid: boolean
}

/** Recompute every hash from genesis forward - the chain links itself. */
function derive(blocks: ChainBlock[]): DerivedBlock[] {
  const out: DerivedBlock[] = []
  let prev = GENESIS_PREV
  for (let i = 0; i < blocks.length; i++) {
    const hash = hashBlock({ index: i, data: blocks[i].data, prevHash: prev, nonce: blocks[i].nonce })
    out.push({ hash, prevHash: prev, valid: meetsDifficulty(hash, DIFFICULTY) })
    prev = hash
  }
  return out
}

/** Synchronously mine an initial valid chain so the sandbox loads green. */
function buildInitialChain(): ChainBlock[] {
  const blocks: ChainBlock[] = []
  let prev = GENESIS_PREV
  for (let i = 0; i < INITIAL_DATA.length; i++) {
    let nonce = 0
    // Small difficulty (2) resolves in well under a millisecond.
    while (!meetsDifficulty(hashBlock({ index: i, data: INITIAL_DATA[i], prevHash: prev, nonce }), DIFFICULTY)) {
      nonce++
    }
    blocks.push({ data: INITIAL_DATA[i], nonce })
    prev = hashBlock({ index: i, data: INITIAL_DATA[i], prevHash: prev, nonce })
  }
  return blocks
}

export function BlockchainLesson() {
  const [blocks, setBlocks] = useState<ChainBlock[]>(buildInitialChain)
  const [miningIndex, setMiningIndex] = useState<number | null>(null)
  const cancelRef = useRef<(() => void) | null>(null)
  const markComplete = useProgress((s) => s.markComplete)

  useEffect(() => () => cancelRef.current?.(), [])

  const derived = derive(blocks)
  const firstBroken = derived.findIndex((d) => !d.valid)

  const editData = (i: number, value: string) => {
    setBlocks((bs) => bs.map((b, idx) => (idx === i ? { ...b, data: value } : b)))
    markComplete('beginner', 'blockchain')
  }

  // Re-mine a single block against the CURRENT hash of the block before it.
  const remineOne = (i: number): Promise<void> => {
    return new Promise((resolve) => {
      const current = derive(blocks)
      const prevHash = i === 0 ? GENESIS_PREV : current[i - 1].hash
      setMiningIndex(i)
      const { promise, cancel } = mineBlockAsync(blocks[i].data, DIFFICULTY, {
        index: i,
        prevHash,
      })
      cancelRef.current = cancel
      promise.then((res) => {
        setBlocks((bs) => bs.map((b, idx) => (idx === i ? { ...b, nonce: res.nonce } : b)))
        resolve()
      })
    })
  }

  // Repair the whole chain: re-mine each broken block in order, because fixing
  // block i changes its hash and therefore breaks block i+1 anew.
  const remineChain = async () => {
    const snapshot = blocks.map((b) => ({ ...b }))
    let prev = GENESIS_PREV
    for (let i = 0; i < snapshot.length; i++) {
      const expected = hashBlock({ index: i, data: snapshot[i].data, prevHash: prev, nonce: snapshot[i].nonce })
      if (!meetsDifficulty(expected, DIFFICULTY)) {
        setMiningIndex(i)
        const { promise } = mineBlockAsync(snapshot[i].data, DIFFICULTY, { index: i, prevHash: prev })
        const res = await promise
        snapshot[i].nonce = res.nonce
        setBlocks(snapshot.map((b) => ({ ...b })))
        prev = res.hash
      } else {
        prev = expected
      }
    }
    setMiningIndex(null)
  }

  const reset = () => {
    cancelRef.current?.()
    setMiningIndex(null)
    setBlocks(buildInitialChain())
  }

  const statusFor = (i: number): BlockStatus => {
    if (miningIndex === i) return 'mining'
    return derived[i].valid ? 'valid' : 'invalid'
  }

  const anyBroken = firstBroken !== -1

  return (
    <Sandbox
      title="The Blockchain"
      subtitle="Each block's hash is baked into the next - that's the chain."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="Why chain blocks together with hashes?" defaultOpen>
            <p>
              On its own, a block is just data with a valid hash. The power comes
              from <strong>linking</strong>: each block includes the previous
              block's hash as one of its ingredients. So a block's hash depends on
              the block before it, which depends on the one before that, all the way
              back to the start.
            </p>
            <p>
              This makes the chain <strong>tamper-evident</strong>. Change anything
              in an old block and its hash changes, which no longer matches the
              "previous hash" stored in the next block, which breaks <em>its</em>{' '}
              hash too. One edit lights up every block after it in red - exactly
              what you saw above.
            </p>
          </Disclosure>

          <Disclosure q="What makes the genesis block special?">
            <p>
              The genesis block is block #0 - the foundation every other block is
              ultimately built on. Because there's no block before it, it has no real
              "previous hash"; we just use a placeholder of all zeros.
            </p>
            <p>
              In real networks the genesis block is hard-coded into the software, so
              every participant starts from the exact same root. If two people
              disagreed about the genesis block, they'd be on entirely different
              blockchains.
            </p>
          </Disclosure>

          <Disclosure q="Why is repairing the chain so expensive?">
            <p>
              That expense is the security. To rewrite one old block convincingly,
              you can't just fix that block - you have to <strong>re-mine</strong>{' '}
              it and then re-mine every block after it, since each one's hash feeds
              the next. The deeper the block, the more proof-of-work you'd have to
              redo.
            </p>
            <p>
              And on a live network you'd have to do all that re-mining{' '}
              <em>faster than everyone else combined</em>, because they keep adding
              honest blocks the whole time. That race is the subject of the next
              lesson.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Every block stores the{' '}
            <Term def="The hash of the block right before it in the chain. Each block points back at its parent this way, so the blocks form a linked sequence instead of a loose pile.">
              previous block's hash
            </Term>
            . The first block (block #0) is the{' '}
            <Term def="The very first block in a chain. It has no parent, so its “previous hash” is just a placeholder of all zeros.">
              genesis block
            </Term>
            . So the blocks aren't just a list - they're cryptographically welded
            together.
          </p>
          <p>
            Edit any block's <strong>data</strong> and its hash changes. That
            breaks the prev-hash link the next block depended on, turning it red
            too - and the damage cascades to the <strong>end of the chain</strong>.
            This is why you can't quietly rewrite history.
          </p>
          <p>
            To repair it you must{' '}
            <Term def="Run proof-of-work again to find a fresh nonce that makes the block valid. Since each block feeds the next, fixing one forces you to redo every block after it.">
              re-mine
            </Term>{' '}
            every block from the break onward. Editing one block forces redoing all
            the work after it.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-500">
            {anyBroken ? (
              <span className="font-semibold text-red-600">
                Chain broken from block #{firstBroken} onward.
              </span>
            ) : (
              <span className="font-semibold text-emerald-600">
                Chain is intact - all links valid.
              </span>
            )}
          </div>
          <Button
            variant={anyBroken ? 'amber' : 'ghost'}
            onClick={remineChain}
            disabled={miningIndex !== null || !anyBroken}
          >
            Re-mine chain
          </Button>
        </div>

        <div className="thin-scroll flex items-stretch gap-2 overflow-x-auto pb-3">
          {blocks.map((b, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-[220px] shrink-0">
                <Block
                  index={i}
                  data={b.data}
                  nonce={b.nonce}
                  prevHash={derived[i].prevHash}
                  hash={derived[i].hash}
                  status={statusFor(i)}
                  onDataChange={(v) => editData(i, v)}
                  highlightPrev={i > 0}
                  footer={
                    <Button
                      variant={derived[i].valid ? 'ghost' : 'amber'}
                      onClick={() => remineOne(i)}
                      disabled={miningIndex !== null}
                      className="w-full !py-1.5 text-xs"
                    >
                      {miningIndex === i ? 'Mining…' : 'Re-mine'}
                    </Button>
                  }
                />
              </div>
              {i < blocks.length - 1 && (
                <Connector hash={derived[i].hash} broken={!derived[i].valid} />
              )}
            </div>
          ))}
        </div>
      </div>
    </Sandbox>
  )
}

/** The animated link between two blocks: the upstream hash flowing forward. */
function Connector({ hash, broken }: { hash: string; broken: boolean }) {
  return (
    <div className="flex w-16 shrink-0 flex-col items-center justify-center">
      <motion.div
        key={hash}
        initial={{ x: -6, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className={`rounded px-1 py-0.5 font-mono text-[9px] ${
          broken ? 'bg-invalid-soft text-red-600' : 'bg-valid-soft text-emerald-700'
        }`}
      >
        {shortHash(hash, 4)}
      </motion.div>
      <svg width="64" height="20" viewBox="0 0 64 20" className="mt-1">
        <defs>
          <marker id={broken ? 'arrowRed' : 'arrowGreen'} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill={broken ? '#ef4444' : '#10b981'} />
          </marker>
        </defs>
        <line
          x1="2"
          y1="10"
          x2="56"
          y2="10"
          stroke={broken ? '#ef4444' : '#10b981'}
          strokeWidth="2"
          strokeDasharray={broken ? '4 3' : '0'}
          markerEnd={`url(#${broken ? 'arrowRed' : 'arrowGreen'})`}
        />
      </svg>
    </div>
  )
}
