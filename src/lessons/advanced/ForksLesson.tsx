// Advanced Lesson 1 - Forks & Reorgs.
//
// Two miners build competing branches on top of a shared genesis block. The
// network follows whichever branch has the most accumulated work (here, the most
// blocks). When the trailing branch overtakes the leader, the canonical chain
// switches - a reorganization - and the previously-accepted blocks are orphaned.
// Every block is really mined (low difficulty) so the hashes genuinely link.

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { mineBlock, shortHash } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const GENESIS_PREV = '0'.repeat(64)
const DIFFICULTY = 2

interface Blk {
  data: string
  nonce: number
  hash: string
  prevHash: string
}

type Winner = 'A' | 'B' | 'tie'

export function ForksLesson() {
  const genesis = useMemo<Blk>(() => {
    const res = mineBlock('Genesis', DIFFICULTY, { index: 0, prevHash: GENESIS_PREV })
    return { data: 'Genesis', nonce: res.nonce, hash: res.hash, prevHash: GENESIS_PREV }
  }, [])

  const [aBlocks, setABlocks] = useState<Blk[]>([])
  const [bBlocks, setBBlocks] = useState<Blk[]>([])
  const [reorgs, setReorgs] = useState(0)
  const [reorgMsg, setReorgMsg] = useState<string | null>(null)
  const prevWinner = useRef<Winner | null>(null)
  const markComplete = useProgress((s) => s.markComplete)

  const winner: Winner =
    aBlocks.length === bBlocks.length ? 'tie' : aBlocks.length > bBlocks.length ? 'A' : 'B'

  useEffect(() => {
    const prev = prevWinner.current
    if (prev && prev !== 'tie' && winner !== 'tie' && prev !== winner) {
      setReorgs((r) => r + 1)
      setReorgMsg(
        `Branch ${winner} overtook branch ${prev} - the network reorganized onto ${winner}, orphaning ${prev}'s extra blocks.`,
      )
    }
    prevWinner.current = winner
  }, [winner])

  const mineOn = (branch: 'A' | 'B') => {
    const blocks = branch === 'A' ? aBlocks : bBlocks
    const setBlocks = branch === 'A' ? setABlocks : setBBlocks
    const prevHash = blocks.length ? blocks[blocks.length - 1].hash : genesis.hash
    const index = blocks.length + 1
    const data = `${branch}${index}`
    const res = mineBlock(data, DIFFICULTY, { index, prevHash })
    setBlocks([...blocks, { data, nonce: res.nonce, hash: res.hash, prevHash }])
    markComplete('advanced', 'forks')
  }

  const reset = () => {
    setABlocks([])
    setBBlocks([])
    setReorgs(0)
    setReorgMsg(null)
    prevWinner.current = null
  }

  return (
    <Sandbox
      title="Forks & Reorgs"
      subtitle="Two branches race. The chain with the most work wins; the loser's blocks are orphaned."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="How do two valid chains exist at once?" defaultOpen>
            <p>
              Mining is a race, and sometimes two miners find a valid next block at
              almost the same moment. For a while the network sees{' '}
              <strong>two equally-valid tips</strong> - a temporary fork. Different
              nodes may have heard about different blocks first, so they briefly
              disagree about the latest block.
            </p>
            <p>
              This is normal and expected. The disagreement is only about the very
              tip; everything before the fork point is still shared history.
            </p>
          </Disclosure>

          <Disclosure q="Which branch wins, and why work not length?">
            <p>
              The rule is <strong>most accumulated proof-of-work</strong>, which
              usually means the longest chain (here, since every block is the same
              difficulty, length and work line up). The next block a miner finds
              extends one branch, breaking the tie. Honest miners always build on the
              heaviest chain they know, so the network quickly converges.
            </p>
            <p>
              Length alone could be gamed with cheap blocks, which is why the true
              metric is total work. On a real network a short chain of
              high-difficulty blocks can outweigh a longer chain of easy ones.
            </p>
          </Disclosure>

          <Disclosure q="What happens to orphaned blocks?">
            <p>
              When a branch loses, its blocks past the fork point are{' '}
              <Term def="A validly-mined block that ends up off the winning chain because a competing branch accumulated more work. Its transactions return to the pool to be mined again.">
                orphaned
              </Term>{' '}
              - discarded from the canonical history. They were valid, but they're no
              longer part of the agreed chain, and the miner loses that block's
              reward.
            </p>
            <p>
              This is why merchants wait for <strong>confirmations</strong>: a block
              buried under several others is extremely unlikely to be orphaned,
              because an attacker would have to out-mine the whole network to replace
              it. One block deep is risky; six deep is practically permanent.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            Both branches start from the same{' '}
            <Term def="The shared block both branches build on. Everything up to the fork point is agreed history.">
              genesis
            </Term>
            . Mine on either side to extend it - they're competing to be the real
            chain.
          </p>
          <p>
            The network always follows the branch with the most work (the{' '}
            <Term def="The chain of blocks the network currently agrees on - the one with the most accumulated proof-of-work.">
              canonical chain
            </Term>
            ). Make the trailing branch longer and a{' '}
            <Term def="A reorganization: the canonical chain switches to a different branch, and the blocks unique to the old branch are orphaned.">
              reorg
            </Term>{' '}
            happens - the other branch's lead blocks get orphaned.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Branch A" value={`${aBlocks.length} blk`} tone={winner === 'A' ? 'valid' : 'neutral'} />
          <Stat label="Branch B" value={`${bBlocks.length} blk`} tone={winner === 'B' ? 'valid' : 'neutral'} />
          <Stat label="Reorgs" value={`${reorgs}`} tone={reorgs ? 'mining' : 'neutral'} />
        </div>

        {/* Fork diagram */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center gap-3">
            <BlockChip label="Genesis" hash={genesis.hash} tone="genesis" />
            <Fan />
            <div className="space-y-3">
              <BranchRow
                name="A"
                blocks={aBlocks}
                canonical={winner === 'A'}
                contested={winner === 'tie'}
              />
              <BranchRow
                name="B"
                blocks={bBlocks}
                canonical={winner === 'B'}
                contested={winner === 'tie'}
              />
            </div>
          </div>
        </div>

        {/* Status line */}
        <div
          className={`rounded-xl px-4 py-2 text-center text-sm font-semibold ${
            winner === 'tie'
              ? 'bg-mining-soft text-amber-700'
              : 'bg-valid-soft text-emerald-700'
          }`}
        >
          {aBlocks.length === 0 && bBlocks.length === 0
            ? 'Mine a block on either branch to start the race.'
            : winner === 'tie'
              ? `Tie at ${aBlocks.length} block${aBlocks.length === 1 ? '' : 's'} each - the network is undecided until someone pulls ahead.`
              : `Branch ${winner} is canonical with ${Math.max(aBlocks.length, bBlocks.length)} blocks. Branch ${winner === 'A' ? 'B' : 'A'}'s lead blocks are orphaned.`}
        </div>

        <AnimatePresence>
          {reorgMsg && winner !== 'tie' && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl border-2 border-mining bg-mining-soft px-4 py-2 text-sm font-medium text-amber-800"
            >
              ⟳ {reorgMsg}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => mineOn('A')}>
            <PickIcon /> Mine on A
          </Button>
          <Button variant="amber" onClick={() => mineOn('B')}>
            <PickIcon /> Mine on B
          </Button>
        </div>
      </div>
    </Sandbox>
  )
}

function BranchRow({
  name,
  blocks,
  canonical,
  contested,
}: {
  name: string
  blocks: Blk[]
  canonical: boolean
  contested: boolean
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
          canonical ? 'bg-valid text-white' : contested ? 'bg-mining text-white' : 'bg-slate-200 text-slate-500'
        }`}
      >
        {name}
      </span>
      {blocks.length === 0 ? (
        <span className="text-xs italic text-slate-400">no blocks yet</span>
      ) : (
        <div className="flex items-center gap-2">
          <AnimatePresence>
            {blocks.map((b, i) => (
              <motion.div
                key={b.hash}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2"
              >
                {i > 0 && <Arrow tone={canonical ? 'valid' : contested ? 'mining' : 'orphan'} />}
                <BlockChip
                  label={b.data}
                  hash={b.hash}
                  tone={canonical ? 'canonical' : contested ? 'contested' : 'orphan'}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

type ChipTone = 'genesis' | 'canonical' | 'contested' | 'orphan'

function BlockChip({ label, hash, tone }: { label: string; hash: string; tone: ChipTone }) {
  const styles: Record<ChipTone, string> = {
    genesis: 'border-ink bg-ink text-white',
    canonical: 'border-valid bg-valid-soft text-emerald-700',
    contested: 'border-mining bg-mining-soft text-amber-700',
    orphan: 'border-slate-200 bg-surface-sunken text-slate-400 line-through decoration-slate-300',
  }
  return (
    <div className={`min-w-[68px] rounded-xl border-2 px-2.5 py-1.5 text-center ${styles[tone]}`}>
      <div className="text-xs font-bold">{label}</div>
      <div className="font-mono text-[9px] opacity-70">{shortHash(hash, 3)}</div>
    </div>
  )
}

function Fan() {
  return (
    <svg width="28" height="80" viewBox="0 0 28 80" className="shrink-0 text-slate-300">
      <path d="M2 40 H12 M12 40 C20 40 20 22 26 22 M12 40 C20 40 20 58 26 58" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function Arrow({ tone }: { tone: 'valid' | 'mining' | 'orphan' }) {
  const color = tone === 'valid' ? '#10b981' : tone === 'mining' ? '#f59e0b' : '#cbd5e1'
  return (
    <svg width="16" height="10" viewBox="0 0 16 10" className="shrink-0">
      <path d="M0 5 H12 M9 2 L12 5 L9 8" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PickIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 13l6 6" />
      <path d="M4 4s3 1 6 4 4 6 4 6" />
      <path d="M3 21l4-1 1-4" />
    </svg>
  )
}
