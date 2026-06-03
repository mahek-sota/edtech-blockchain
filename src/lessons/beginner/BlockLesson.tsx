// Lesson 2 - A Block.
//
// The learner edits the block's data and picks a difficulty (number of leading
// zero hex digits). Pressing "Mine" runs a REAL proof-of-work search: the async
// miner loops the nonce upward, and we surface the live attempt count and the
// current (failing) hash until one finally meets the target.

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { hashBlock, meetsDifficulty, mineBlockAsync } from '../../lib/crypto'
import { Block, type BlockStatus } from '../../components/Block'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const PREV_HASH = '0'.repeat(64)
const DEFAULT_DATA = 'Alice pays Bob 10 coins'

export function BlockLesson() {
  const [data, setData] = useState(DEFAULT_DATA)
  const [difficulty, setDifficulty] = useState(3)
  const [nonce, setNonce] = useState(0)
  const [hash, setHash] = useState(() => hashBlock({ index: 0, data: DEFAULT_DATA, prevHash: PREV_HASH, nonce: 0 }))
  const [mining, setMining] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [solved, setSolved] = useState(false)
  const cancelRef = useRef<(() => void) | null>(null)
  const markComplete = useProgress((s) => s.markComplete)

  // Any edit to data or difficulty invalidates the current solution.
  const recompute = (nextData: string, nextNonce: number) => {
    setHash(hashBlock({ index: 0, data: nextData, prevHash: PREV_HASH, nonce: nextNonce }))
  }

  useEffect(() => {
    return () => cancelRef.current?.()
  }, [])

  const onDataChange = (value: string) => {
    cancelRef.current?.()
    setMining(false)
    setData(value)
    setNonce(0)
    setSolved(false)
    setAttempts(0)
    recompute(value, 0)
  }

  const onDifficultyChange = (value: number) => {
    cancelRef.current?.()
    setMining(false)
    setDifficulty(value)
    setSolved(false)
    setAttempts(0)
  }

  const mine = () => {
    cancelRef.current?.()
    setMining(true)
    setSolved(false)
    setAttempts(0)
    const { promise, cancel } = mineBlockAsync(data, difficulty, {
      index: 0,
      prevHash: PREV_HASH,
      onProgress: (att, h, n) => {
        setAttempts(att)
        setHash(h)
        setNonce(n)
      },
    })
    cancelRef.current = cancel
    promise.then((res) => {
      setNonce(res.nonce)
      setHash(res.hash)
      setAttempts(res.attempts)
      setMining(false)
      const ok = meetsDifficulty(res.hash, difficulty)
      setSolved(ok)
      if (ok) markComplete('beginner', 'block')
    })
  }

  const reset = () => {
    cancelRef.current?.()
    setData(DEFAULT_DATA)
    setDifficulty(3)
    setNonce(0)
    setMining(false)
    setAttempts(0)
    setSolved(false)
    recompute(DEFAULT_DATA, 0)
  }

  const valid = solved && meetsDifficulty(hash, difficulty)
  const status: BlockStatus = mining ? 'mining' : valid ? 'valid' : 'invalid'

  return (
    <Sandbox
      title="A Block"
      subtitle="Mining is just guessing a number until the hash looks right."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What is mining, exactly?" defaultOpen>
            <p>
              Mining sounds like digging, but it's really just{' '}
              <strong>guessing</strong>. The miner takes the block, tries a nonce,
              and hashes it. If the resulting hash doesn't start with enough zeros,
              it bumps the nonce by one and hashes again. And again. Millions of
              times a second.
            </p>
            <p>
              There's no skill or strategy to it - because the{' '}
              <Term def="Change one character of the input and about half the hash digits flip, with no pattern. So you can't nudge a hash toward the target; you can only try a fresh nonce and see what comes out.">
                avalanche effect
              </Term>{' '}
              makes each hash unpredictable, you genuinely cannot do better than
              trying numbers at random until one happens to work. It's a lottery
              where buying more tickets (more guesses per second) is your only edge.
            </p>
            <p>
              The instant a winning nonce turns up, mining for that block is over.
              Anyone else can verify it with a <strong>single</strong> hash - hard
              to find, trivial to check.
            </p>
          </Disclosure>

          <Disclosure q="Why do all this seemingly pointless work?">
            <p>
              The work is the point. Making a valid block <strong>expensive</strong>{' '}
              to produce is what stops people from rewriting history: as you'll see
              in the next lesson, faking the chain would mean redoing every block's
              mining faster than the entire rest of the network combined.
            </p>
            <p>
              So why would anyone burn electricity doing it? <strong>Rewards.</strong>{' '}
              On a real network the miner who finds a valid block is paid in new
              coins plus the fees from the transactions inside it. That incentive is
              what keeps honest miners showing up and securing the chain.
            </p>
          </Disclosure>

          <Disclosure q="What does the difficulty slider actually change?">
            <p>
              Difficulty is the number of leading zeros a hash must have. Each extra
              required zero makes valid hashes about <strong>16× rarer</strong>, so
              the miner needs roughly 16× more guesses. Slide it from 4 to 5 and
              watch the attempt counter explode.
            </p>
            <p>
              Real networks adjust this number automatically. As more computers join
              and guessing gets faster, the difficulty rises to keep new blocks
              arriving at a steady pace - about every 10 minutes on Bitcoin, no
              matter how much hardware is thrown at it.
            </p>
          </Disclosure>

          <Disclosure q="Is this the same mining Bitcoin does?">
            <p>
              Yes - the mechanism is identical. The only difference is scale. Here
              the difficulty is tiny so a block solves in your browser in a moment.
              Bitcoin's difficulty is astronomically higher, so the whole planet's
              mining hardware working together still takes around 10 minutes per
              block.
            </p>
            <p>
              Everything you're doing here - hashing the block, hunting for a nonce,
              checking it against a target - is exactly what specialized mining
              machines do, just billions of times faster.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            A block bundles the <strong>data</strong> we want to store with a{' '}
            <Term def="“Number used once.” It's just a counter the miner is free to change. Everything else in the block stays fixed; only the nonce gets bumped, over and over, until the hash comes out right.">
              nonce
            </Term>{' '}
            and runs both through the same hash function from Lesson 1. The network
            accepts the block as valid only if that hash starts with a certain
            number of zeros - the{' '}
            <Term def="How many leading zeros the hash must have. More required zeros means fewer numbers work, so the miner has to try far more nonces before getting lucky.">
              difficulty
            </Term>
            .
          </p>
          <p>
            Because hashes are unpredictable, there's no clever shortcut: the only
            way to find a nonce that works is to{' '}
            <strong>try them one by one</strong>. That guess-until-it-fits effort is{' '}
            <Term def="The proof that a miner really did spend the computing effort: anyone can check the winning hash in an instant, but finding it took millions of guesses.">
              proof-of-work
            </Term>
            . Press Mine and watch the attempt counter climb until a hash finally
            slips under the target.
          </p>
          <p className="text-xs text-slate-400">
            Each extra zero makes mining ~16× harder. Try difficulty 4 vs 5.
          </p>
        </ExplainPanel>
      }
    >
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_240px]">
        <Block
          index={0}
          data={data}
          nonce={nonce}
          prevHash={PREV_HASH}
          hash={hash}
          status={status}
          expanded
          onDataChange={onDataChange}
        />

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Difficulty
              </label>
              <span className="font-mono text-sm font-bold text-brand-deep">
                {difficulty} zero{difficulty !== 1 ? 's' : ''}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={difficulty}
              onChange={(e) => onDifficultyChange(Number(e.target.value))}
              disabled={mining}
              className="mt-2 w-full accent-brand"
            />
            <div className="mt-1 font-mono text-xs text-slate-400">
              target: {'0'.repeat(difficulty)}
              <span className="text-slate-300">…</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Attempts" value={attempts.toLocaleString()} tone={mining ? 'mining' : 'neutral'} />
            <Stat
              label="Status"
              value={mining ? 'mining' : valid ? 'solved' : 'unsolved'}
              tone={mining ? 'mining' : valid ? 'valid' : 'invalid'}
            />
          </div>

          {mining ? (
            <Button variant="danger" onClick={() => cancelRef.current?.()} className="w-full">
              Stop
            </Button>
          ) : (
            <Button variant={valid ? 'ghost' : 'amber'} onClick={mine} className="w-full">
              <PickIcon /> {valid ? 'Re-mine' : 'Mine block'}
            </Button>
          )}

          {valid && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl bg-valid-soft px-3 py-2 text-xs font-medium text-emerald-700"
            >
              ✓ Found a nonce after {attempts.toLocaleString()} tries. The hash now
              starts with {difficulty} zero{difficulty !== 1 ? 's' : ''}.
            </motion.div>
          )}
        </div>
      </div>
    </Sandbox>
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
