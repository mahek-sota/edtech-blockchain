// Lesson 1 - Hashing.
//
// Learner types text; the SHA-256 updates live. We diff the new hash against the
// previous one and highlight every hex digit that changed, making the avalanche
// effect impossible to miss: one keystroke flips ~half the output.

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { hashString } from '../../lib/crypto'
import { Sandbox } from '../../components/Sandbox'
import { ExplainPanel, Stat, Button, Term, DeepDive, Disclosure } from '../../components/ui'
import { useProgress } from '../../store/progress'

const DEFAULT_TEXT = 'Blockchain is just a chain of hashes.'

export function HashingLesson() {
  const [text, setText] = useState(DEFAULT_TEXT)
  const hash = useMemo(() => hashString(text), [text])
  const prevHashRef = useRef(hash)
  const [changed, setChanged] = useState<boolean[]>(() => hash.split('').map(() => false))
  const markComplete = useProgress((s) => s.markComplete)

  // After each change, compute which nibbles flipped vs the previous hash.
  useEffect(() => {
    const prev = prevHashRef.current
    setChanged(hash.split('').map((c, i) => c !== prev[i]))
    prevHashRef.current = hash
    if (text !== DEFAULT_TEXT) markComplete('beginner', 'hashing')
  }, [hash, text, markComplete])

  const changedNibbles = changed.filter(Boolean).length
  const pctChanged = Math.round((changedNibbles / 64) * 100)

  const reset = () => {
    setText(DEFAULT_TEXT)
    prevHashRef.current = hashString(DEFAULT_TEXT)
    setChanged(new Array(64).fill(false))
  }

  return (
    <Sandbox
      title="Hashing"
      subtitle="A hash is a fingerprint: same input → same output, every time."
      onReset={reset}
      deepDive={
        <DeepDive>
          <Disclosure q="What is a hash, really?" defaultOpen>
            <p>
              A hash function is a one-way machine: feed in <em>any</em> data - a
              word, a whole book, a photo - and it spits out a short,
              fixed-length string of characters. SHA-256 always returns exactly 64
              hex characters, whether the input was one letter or a million.
            </p>
            <p>
              That output is effectively a <strong>fingerprint</strong> for the
              input. Two different inputs practically never produce the same hash,
              so a matching hash is strong evidence the data is identical and
              untouched.
            </p>
          </Disclosure>

          <Disclosure q="Why can't you reverse a hash?">
            <p>
              Hashing throws information away as it scrambles. The output is the same
              size no matter how big the input was, so countless different inputs map
              into the same space of possible hashes - there's simply no formula to
              walk backwards to "the" original.
            </p>
            <p>
              The only way to find an input that produces a given hash is to keep
              trying inputs until one matches. With 2<sup>256</sup> possible outputs
              (more than there are atoms in the observable universe), that's
              hopeless. This one-way-ness is exactly what makes mining a genuine
              contest in the next lessons.
            </p>
          </Disclosure>

          <Disclosure q="Where are hashes used in real life?">
            <p>
              Far beyond blockchains. When a website stores your password, it
              usually stores the <em>hash</em>, not the password itself - so a leak
              doesn't hand over your actual secret. Software downloads publish a hash
              so you can confirm the file wasn't tampered with. Git names every
              commit by its hash.
            </p>
            <p>
              In a blockchain, hashing is the glue for everything that follows:
              identifying blocks, linking them together, and powering mining.
            </p>
          </Disclosure>
        </DeepDive>
      }
      explanation={
        <ExplainPanel title="What's happening">
          <p>
            A{' '}
            <Term def="A function that turns any input into a fixed-size string of characters. Think of it as a fingerprint for data: tiny and unique to whatever went in.">
              hash
            </Term>{' '}
            is like a fingerprint for data.{' '}
            <Term def="The specific hash function (Secure Hash Algorithm, 256-bit) used by Bitcoin and many others. It always returns 64 hex characters.">
              SHA-256
            </Term>{' '}
            turns any text into a fixed 64-character fingerprint. It's{' '}
            <Term def="Same input → same output, every single time. No randomness involved, so anyone can recompute the hash and get an identical result.">
              deterministic
            </Term>{' '}
            - the same input always gives the same hash - but effectively
            impossible to run backwards from a hash to the original text.
          </p>
          <p>
            The surprising part is the{' '}
            <Term def="Change even one character of the input and about half of the output digits flip, with no predictable pattern. A small change causes a huge, scattered effect - like a tiny push starting an avalanche.">
              avalanche effect
            </Term>
            : change a single character and roughly half the output digits flip,
            with no pattern. Try adding a period or changing one letter and watch
            the highlighted digits below.
          </p>
          <p className="text-xs text-slate-400">
            This is a real SHA-256 computed in your browser - not a simulation.
          </p>
        </ExplainPanel>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Input text
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
            placeholder="Type anything…"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Stat label="Input length" value={`${text.length} ch`} />
          <Stat
            label="Digits changed"
            value={`${changedNibbles}/64`}
            tone={changedNibbles ? 'brand' : 'neutral'}
          />
          <Stat
            label="Output flipped"
            value={`${pctChanged}%`}
            tone={pctChanged > 30 ? 'invalid' : 'neutral'}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              SHA-256 output
            </span>
            <span className="text-[11px] text-slate-400">
              highlighted = changed since last edit
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-ink p-4">
            <div className="hash-text flex flex-wrap gap-y-1 font-mono text-sm leading-relaxed tracking-wide">
              {hash.split('').map((ch, i) => (
                <motion.span
                  key={`${i}-${ch}`}
                  initial={changed[i] ? { scale: 1.5, color: '#fbbf24' } : false}
                  animate={{ scale: 1, color: changed[i] ? '#fbbf24' : '#e2e8f0' }}
                  transition={{ duration: 0.4 }}
                  className={changed[i] ? 'font-bold' : ''}
                >
                  {ch}
                </motion.span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Try a tiny tweak:</span>
          <Button
            variant="ghost"
            onClick={() => setText((t) => t + '.')}
            className="!px-3 !py-1 text-xs"
          >
            Add a period
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              setText((t) =>
                t.length ? t[0].toUpperCase() === t[0]
                  ? t[0].toLowerCase() + t.slice(1)
                  : t[0].toUpperCase() + t.slice(1) : t,
              )
            }
            className="!px-3 !py-1 text-xs"
          >
            Flip first letter's case
          </Button>
        </div>
      </div>
    </Sandbox>
  )
}
